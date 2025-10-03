import React, { useState, useCallback } from 'react';
import { View, Text, StyleSheet, FlatList, Button, TextInput, TouchableOpacity, Alert, Modal } from 'react-native';
import { useFocusEffect, useRoute } from '@react-navigation/native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as tasksService from '../services/tasksService';
import * as Notifications from 'expo-notifications';
import DateTimePicker from '@react-native-community/datetimepicker';

const TasksScreen = () => {
  const route = useRoute();
  const { eventId, eventName } = route.params;

  const [tasks, setTasks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [newTask, setNewTask] = useState('');
  const [showModal, setShowModal] = useState(false);
  const [editingTask, setEditingTask] = useState(null);
  const [desc, setDesc] = useState('');
  const [dueDate, setDueDate] = useState(null);
  const [showPicker, setShowPicker] = useState(false);
  const [filter, setFilter] = useState('All');

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const list = await tasksService.listTasks(eventId);
      setTasks(list);
      try { await AsyncStorage.setItem(`tasks_${eventId}`, JSON.stringify(list)); } catch {}
    } catch (err) {
      Alert.alert('Error', err.message || 'Failed to load tasks');
    } finally {
      setLoading(false);
    }
  }, [eventId]);

  useFocusEffect(
    useCallback(() => {
      (async () => {
        try {
          const cached = await AsyncStorage.getItem(`tasks_${eventId}`);
          if (cached) setTasks(JSON.parse(cached));
        } catch {}
        await load();
      })();
    }, [load])
  );

  const scheduleNotification = async (task) => {
    try {
      if (!task.dueDate) return;
      await Notifications.requestPermissionsAsync();
      const when = new Date(task.dueDate);
      await Notifications.scheduleNotificationAsync({
        content: { title: 'Task due', body: task.description },
        trigger: { date: when },
      });
    } catch {}
  };

  const openAdd = () => {
    setEditingTask(null);
    setDesc('');
    setDueDate(null);
    setShowModal(true);
  };

  const openEdit = (task) => {
    setEditingTask(task);
    setDesc(task.description || '');
    setDueDate(task.dueDate ? new Date(task.dueDate) : null);
    setShowModal(true);
  };

  const save = async () => {
    if (!desc.trim()) return;
    try {
      if (editingTask) {
        const updated = await tasksService.updateTask(editingTask._id, { description: desc, dueDate: dueDate ? dueDate.toISOString() : null });
        setTasks(tasks.map((t) => (t._id === editingTask._id ? updated : t)));
        await scheduleNotification(updated);
      } else {
        const created = await tasksService.addTask(eventId, { description: desc, dueDate: dueDate ? dueDate.toISOString() : undefined });
        setTasks([created, ...tasks]);
        await scheduleNotification(created);
      }
      setShowModal(false);
    } catch (err) {
      Alert.alert('Error', err.message || 'Failed to save task');
    }
  };

  const addQuick = async () => {
    if (!newTask.trim()) return;
    try {
      const task = await tasksService.addTask(eventId, { description: newTask });
      setTasks([task, ...tasks]);
      setNewTask('');
      await scheduleNotification(task);
    } catch (err) {
      Alert.alert('Error', err.message || 'Failed to add task');
    }
  };

  const toggleComplete = async (task) => {
    try {
      const updated = await tasksService.updateTask(task._id, { isComplete: !task.isComplete });
      setTasks(tasks.map((t) => (t._id === task._id ? updated : t)));
    } catch (err) {
      Alert.alert('Error', err.message || 'Failed to update task');
    }
  };

  const remove = async (taskId) => {
    try {
      await tasksService.deleteTask(taskId);
      setTasks(tasks.filter((t) => t._id !== taskId));
    } catch (err) {
      Alert.alert('Error', err.message || 'Failed to delete task');
    }
  };

  const addTemplateTasks = async (template) => {
    const templates = {
      Birthday: ['Order cake', 'Send invitations', 'Book venue'],
      Workshop: ['Prepare slides', 'Send reminder email', 'Arrange catering'],
      Wedding: ['Book venue', 'Hire photographer', 'Send save-the-dates'],
      Conference: ['Confirm speakers', 'Publish agenda', 'Arrange AV'],
    };
    const list = templates[template] || [];
    for (const d of list) {
      try {
        const task = await tasksService.addTask(eventId, { description: d });
        setTasks((prev) => [task, ...prev]);
      } catch {}
    }
  };

  const filteredTasks = tasks
    .filter(t => {
      if (filter === 'Due Soon') return t.dueDate && new Date(t.dueDate).getTime() - Date.now() < 72*60*60*1000 && !t.isComplete;
      if (filter === 'Completed') return t.isComplete;
      return true;
    })
    .sort((a,b) => {
      const ad = a.dueDate ? new Date(a.dueDate).getTime() : Infinity;
      const bd = b.dueDate ? new Date(b.dueDate).getTime() : Infinity;
      return ad - bd;
    });

  const TaskRow = React.memo(({ item }) => (
    <View style={styles.item}>
      <TouchableOpacity onPress={() => toggleComplete(item)} accessibilityLabel={`Toggle complete ${item.description}`} accessibilityRole="button">
        <Text style={[styles.desc, item.isComplete && styles.complete]}>{item.description}{item.dueDate ? `  •  ${new Date(item.dueDate).toLocaleDateString()}` : ''}</Text>
      </TouchableOpacity>
      <View style={{ flexDirection: 'row', alignItems: 'center' }}>
        <Button title="Edit" onPress={() => openEdit(item)} accessibilityLabel={`Edit task ${item.description}`} />
        <View style={{ width: 6 }} />
        <TouchableOpacity onPress={() => remove(item._id)} accessibilityLabel={`Delete task ${item.description}`} accessibilityRole="button">
          <Text style={styles.delete}>Delete</Text>
        </TouchableOpacity>
      </View>
    </View>
  ));

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Tasks for {eventName}</Text>
      <View style={styles.templatesRow}>
        <Button title="All" onPress={() => setFilter('All')} />
        <Button title="Due Soon" onPress={() => setFilter('Due Soon')} />
        <Button title="Completed" onPress={() => setFilter('Completed')} />
      </View>
      <View style={styles.templatesRow}>
        <Button title="Birthday" onPress={() => addTemplateTasks('Birthday')} />
        <Button title="Workshop" onPress={() => addTemplateTasks('Workshop')} />
        <Button title="Wedding" onPress={() => addTemplateTasks('Wedding')} />
        <Button title="Conference" onPress={() => addTemplateTasks('Conference')} />
      </View>
      <View style={styles.addRow}>
        <TextInput style={styles.input} placeholder="Quick add task" value={newTask} onChangeText={setNewTask} />
        <Button title="Add" onPress={addQuick} />
      </View>
      <Button title="Add with due date" onPress={openAdd} />
      <View style={{ height: 8 }} />
      {loading ? (
        <Text>Loading...</Text>
      ) : (
        <FlatList
          data={filteredTasks}
          keyExtractor={(i) => i._id.toString()}
          renderItem={({ item }) => <TaskRow item={item} />}
          initialNumToRender={12}
          getItemLayout={(_d, i) => ({ length: 56, offset: 56 * i, index: i })}
          accessibilityLabel="Tasks List"
          accessibilityRole="list"
        />
      )}

      <Modal visible={showModal} transparent={true} onRequestClose={() => setShowModal(false)}>
        <View style={styles.modalBackdrop}>
          <View style={styles.modal}>
            <Text style={styles.modalTitle}>{editingTask ? 'Edit Task' : 'Add Task'}</Text>
            <TextInput value={desc} onChangeText={setDesc} placeholder="Task description" style={styles.modalInput} />
            <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 12 }}>
              <Text style={{ marginRight: 8 }}>Due date:</Text>
              <Button title={dueDate ? new Date(dueDate).toLocaleDateString() : 'Pick date'} onPress={() => setShowPicker(true)} />
              {dueDate && <View style={{ width: 6 }} />}
              {dueDate && <Button title="Clear" onPress={() => setDueDate(null)} />}
            </View>
            {showPicker && (
              <DateTimePicker
                value={dueDate || new Date()}
                mode="date"
                onChange={(e, d) => {
                  setShowPicker(false);
                  if (d) setDueDate(d);
                }}
              />
            )}
            <View style={{ flexDirection: 'row', justifyContent: 'flex-end' }}>
              <Button title="Cancel" onPress={() => setShowModal(false)} />
              <View style={{ width: 8 }} />
              <Button title="Save" onPress={save} />
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, padding: 12 },
  title: { fontSize: 18, fontWeight: 'bold', marginBottom: 12, textAlign: 'center' },
  addRow: { flexDirection: 'row', marginBottom: 12 },
  input: { flex: 1, borderWidth: 1, borderColor: '#ccc', borderRadius: 4, paddingHorizontal: 8, marginRight: 8 },
  item: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 10, borderBottomWidth: 1, borderBottomColor: '#eee' },
  desc: { fontSize: 16 },
  complete: { textDecorationLine: 'line-through', color: 'green' },
  delete: { color: 'red', paddingHorizontal: 8, paddingVertical: 6 },
  templatesRow: { flexDirection: 'row', justifyContent: 'space-around', marginBottom: 8 },
  modalBackdrop: { flex: 1, backgroundColor: 'rgba(0,0,0,0.4)', justifyContent: 'center', alignItems: 'center' },
  modal: { backgroundColor: 'white', padding: 16, borderRadius: 8, width: '90%' },
  modalTitle: { fontSize: 16, fontWeight: '600', marginBottom: 12 },
  modalInput: { borderWidth: 1, borderColor: '#ccc', borderRadius: 6, paddingHorizontal: 10, height: 40, marginBottom: 12 },
});

export default TasksScreen;
