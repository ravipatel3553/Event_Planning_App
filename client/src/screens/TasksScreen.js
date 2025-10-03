import React, { useState, useCallback } from 'react';
import { View, Text, StyleSheet, FlatList, Button, TextInput, TouchableOpacity, Alert } from 'react-native';
import { useFocusEffect, useRoute } from '@react-navigation/native';
import * as tasksService from '../services/tasksService';

const TasksScreen = () => {
  const route = useRoute();
  const { eventId, eventName } = route.params;

  const [tasks, setTasks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [newTask, setNewTask] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const list = await tasksService.listTasks(eventId);
      setTasks(list);
    } catch (err) {
      Alert.alert('Error', err.message || 'Failed to load tasks');
    } finally {
      setLoading(false);
    }
  }, [eventId]);

  useFocusEffect(load);

  const add = async () => {
    if (!newTask.trim()) return;
    try {
      const task = await tasksService.addTask(eventId, { description: newTask });
      setTasks([task, ...tasks]);
      setNewTask('');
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

  const renderItem = ({ item }) => (
    <View style={styles.item}>
      <TouchableOpacity onPress={() => toggleComplete(item)}>
        <Text style={[styles.desc, item.isComplete && styles.complete]}>{item.description}</Text>
      </TouchableOpacity>
      <TouchableOpacity onPress={() => remove(item._id)}>
        <Text style={styles.delete}>Delete</Text>
      </TouchableOpacity>
    </View>
  );

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Tasks for {eventName}</Text>
      <View style={styles.addRow}>
        <TextInput style={styles.input} placeholder="New task" value={newTask} onChangeText={setNewTask} />
        <Button title="Add" onPress={add} />
      </View>
      {loading ? (
        <Text>Loading...</Text>
      ) : (
        <FlatList data={tasks} keyExtractor={(i) => i._id.toString()} renderItem={renderItem} />
      )}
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
  delete: { color: 'red' },
});

export default TasksScreen;
