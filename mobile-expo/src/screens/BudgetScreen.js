import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  FlatList,
  Button,
  StyleSheet,
  ActivityIndicator,
  TouchableOpacity,
  Alert,
  Modal,
  TextInput,
  ScrollView,
} from 'react-native';
import { useFocusEffect, useNavigation, useRoute } from '@react-navigation/native';
import * as budgetService from '../services/budgetService';
import { Formik } from 'formik';
import * as Yup from 'yup';
import { MaterialIcons } from '@expo/vector-icons';
import { VictoryPie } from 'victory-native';
import { ProgressBar } from 'react-native-paper';
import AsyncStorage from '@react-native-async-storage/async-storage';

const ExpenseSchema = Yup.object().shape({
  description: Yup.string().required('Description is required'),
  category: Yup.string().required('Category is required'),
  estimatedAmount: Yup.number().typeError('Estimated amount must be a number').min(0, 'Amount cannot be negative'),
  actualAmount: Yup.number().typeError('Actual amount must be a number or empty').nullable().min(0, 'Amount cannot be negative'),
  paymentStatus: Yup.string().oneOf(['Unpaid', 'Partial', 'Paid']).required(),
});

const OptionSelect = ({ label, value, options, onChange }) => {
  const [open, setOpen] = useState(false);
  const selectedValue = value || options?.[0] || '';
  return (
    <View style={{ width: '100%' }}>
      <Text style={styles.label}>{label}</Text>
      <TouchableOpacity style={styles.select} onPress={() => setOpen(true)} activeOpacity={0.8}>
        <Text style={styles.selectText}>{selectedValue}</Text>
        <MaterialIcons name="arrow-drop-down" size={24} color="#555" />
      </TouchableOpacity>
      <Modal visible={open} transparent={false} animationType="slide" onRequestClose={() => setOpen(false)}>
        <View style={styles.selectModalContainer}>
          <Text style={styles.modalTitle}>{label}</Text>
          <ScrollView style={{ width: '100%' }}>
            {options.map((opt) => {
              const isSelected = opt === selectedValue;
              return (
                <TouchableOpacity key={opt} style={styles.selectOption} onPress={() => { onChange(opt); setOpen(false); }}>
                  <Text style={[styles.optionText, isSelected && styles.optionTextSelected]}>{opt}</Text>
                  {isSelected && <MaterialIcons name="check" size={20} color="#007bff" />}
                </TouchableOpacity>
              );
            })}
          </ScrollView>
          <View style={{ height: 12 }} />
          <Button title="Close" onPress={() => setOpen(false)} />
        </View>
      </Modal>
    </View>
  );
};

const BudgetScreen = () => {
  const navigation = useNavigation();
  const route = useRoute();
  const { eventId, eventName, __testQuickLoad } = route.params || {};

  const [summary, setSummary] = useState({ totalSpent: 0, byCategory: [] });
  const [expenses, setExpenses] = useState([]);
  const [isLoading, setIsLoading] = useState(__testQuickLoad ? false : true);
  const [error, setError] = useState(null);
  const [isModalVisible, setIsModalVisible] = useState(false);
  const [editingExpense, setEditingExpense] = useState(null);
  const [totalBudget, setTotalBudget] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('All');
  const [sortKey, setSortKey] = useState('amount'); // amount|status

  const expenseCategories = ['Venue', 'Catering', 'Decor', 'Entertainment', 'Other'];
  const paymentOptions = ['Unpaid', 'Partial', 'Paid'];

  const filteredExpenses = expenses
    .filter(e => categoryFilter === 'All' ? true : e.category === categoryFilter)
    .sort((a,b) => {
      if (sortKey === 'status') return String(a.paymentStatus||'').localeCompare(String(b.paymentStatus||''));
      const aa = Number(a.actualAmount || a.estimatedAmount || 0);
      const bb = Number(b.actualAmount || b.estimatedAmount || 0);
      return bb - aa;
    });

  const fetchAll = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const [sumRes, list] = await Promise.all([
        budgetService.getBudget(eventId),
        budgetService.listExpenses(eventId),
      ]);
      setSummary(sumRes);
      setTotalBudget(String(sumRes.totalBudget ?? ''));
      setExpenses(list);
      try { await AsyncStorage.setItem(`budget_${eventId}`, JSON.stringify({ sumRes, list })); } catch {}
    } catch (err) {
      setError(err.message || 'Failed to fetch budget.');
      setSummary({ totalSpent: 0, byCategory: [] });
      setExpenses([]);
    } finally {
      setIsLoading(false);
    }
  }, [eventId]);

  useFocusEffect(
    React.useCallback(() => {
      if (__testQuickLoad) {
        setIsLoading(false);
        return;
      }
      (async () => {
        try {
          const cached = await AsyncStorage.getItem(`budget_${eventId}`);
          if (cached) {
            const p = JSON.parse(cached);
            if (p.sumRes) {
              setSummary(p.sumRes);
              setTotalBudget(String(p.sumRes.totalBudget ?? ''));
            }
            if (p.list) setExpenses(p.list);
          }
        } catch {}
        fetchAll();
      })();
    }, [fetchAll])
  );

  // Fallback: ensure data loads even if focus effect isn't triggered in test environments
  useEffect(() => {
    if (__testQuickLoad) {
      setIsLoading(false);
      return;
    }
    fetchAll();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const baseInitialValues = {
    description: '',
    category: 'Other',
    estimatedAmount: '',
    actualAmount: '',
    paymentStatus: 'Unpaid',
  };

  const currentInitialValues = editingExpense
    ? {
        description: editingExpense.description ?? '',
        category: editingExpense.category ?? 'Other',
        estimatedAmount:
          editingExpense.estimatedAmount != null ? String(editingExpense.estimatedAmount) : '',
        actualAmount:
          editingExpense.actualAmount != null ? String(editingExpense.actualAmount) : '',
        paymentStatus: editingExpense.paymentStatus ?? 'Unpaid',
      }
    : baseInitialValues;

  const openAddModal = () => {
    setEditingExpense(null);
    setIsModalVisible(true);
  };

  const openEditModal = (expense) => {
    setEditingExpense(expense);
    setIsModalVisible(true);
  };

  const handleSaveExpense = async (values, { setSubmitting, setStatus }) => {
    setStatus(null);
    const payload = {
      description: values.description,
      category: values.category,
      estimatedAmount: values.estimatedAmount ? parseFloat(values.estimatedAmount) : undefined,
      actualAmount: values.actualAmount ? parseFloat(values.actualAmount) : undefined,
      paymentStatus: values.paymentStatus,
    };

    try {
      if (editingExpense && editingExpense._id) {
        const prev = expenses;
        const optimistic = { ...editingExpense, ...payload };
        setExpenses(prev.map((e) => (e._id === editingExpense._id ? optimistic : e)));
        try {
          const res = await budgetService.updateExpense(eventId, editingExpense._id, payload);
          const updated = res.expense || optimistic;
          setExpenses((cur) => cur.map((e) => (e._id === editingExpense._id ? updated : e)));
        } catch (e) {
          setExpenses(prev);
          throw e;
        }
      } else {
        const temp = { _id: `tmp-${Date.now()}`, ...payload };
        setExpenses([temp, ...expenses]);
        try {
          const res = await budgetService.addExpense(eventId, payload);
          const created = res.expense || temp;
          setExpenses((cur) => cur.map((e) => (e._id === temp._id ? created : e)));
        } catch (e) {
          setExpenses((cur) => cur.filter((e) => e._id !== temp._id));
          throw e;
        }
      }
      setIsModalVisible(false);
    } catch (err) {
      setStatus(err.message || 'Failed to save expense.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDeleteExpense = (expenseId) => {
    Alert.alert('Confirm Delete', 'Are you sure you want to remove this expense item?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        onPress: async () => {
          try {
            const prev = expenses;
            setExpenses(prev.filter((e) => e._id !== expenseId));
            try {
              await budgetService.deleteExpense(eventId, expenseId);
            } catch (e) {
              setExpenses(prev);
              throw e;
            }
          } catch (err) {
            Alert.alert('Error', err.message || 'An error occurred.');
          }
        },
        style: 'destructive',
      },
    ]);
  };

  const togglePaid = async (expense) => {
    const next = expense.paymentStatus === 'Paid' ? 'Unpaid' : 'Paid';
    try {
      await budgetService.updateExpense(eventId, expense._id, { paymentStatus: next });
      fetchAll();
    } catch (e) {
      Alert.alert('Error', e.message || 'Failed to update payment status');
    }
  };

  const saveTotalBudget = async () => {
    try {
      await budgetService.updateOverallBudget(eventId, totalBudget || 0);
      const sumRes = await budgetService.getBudget(eventId);
      setSummary(sumRes);
      setTotalBudget(String(sumRes.totalBudget ?? totalBudget));
      Alert.alert('Saved', 'Total budget updated');
    } catch (e) {
      Alert.alert('Error', e.message || 'Failed to save budget');
    }
  };

  const ExpenseRow = React.memo(({ item }) => (
    <View style={styles.expenseItem}>
      <View style={styles.expenseInfo}>
        <Text style={styles.expenseDesc}>{item.description} ({item.category})</Text>
        <Text>Est: ${Number(item.estimatedAmount || 0).toFixed(2)} | Actual: ${Number(item.actualAmount || 0).toFixed(2)}</Text>
        <Text>Status: <Text style={{ fontWeight: 'bold', color: item.paymentStatus === 'Paid' ? 'green' : item.paymentStatus === 'Partial' ? '#cc8400' : '#a00' }}>{item.paymentStatus || 'Unpaid'}</Text></Text>
      </View>
      <View style={styles.expenseActions}>
          <Button title="Edit" onPress={() => openEditModal(item)} accessibilityLabel={`Edit expense ${item.description}`} />
          <View style={{ width: 8 }} />
          <Button title={item.paymentStatus === 'Paid' ? 'Mark Unpaid' : 'Mark Paid'} onPress={() => togglePaid(item)} accessibilityLabel="Toggle paid status" />
          <TouchableOpacity onPress={() => handleDeleteExpense(item._id)} style={styles.deleteButton} accessibilityLabel={`Delete expense ${item.description}`} accessibilityRole="button">
              <Text style={styles.deleteButtonText}>X</Text>
          </TouchableOpacity>
      </View>
    </View>
  ));

  if (isLoading) {
    return <View style={styles.centeredMessage}><ActivityIndicator testID="budgetLoading" size="large" color="#0000ff" /></View>;
  }

  if (error) {
    return (
        <View style={styles.centeredMessage}>
            <Text style={styles.errorText}>{error}</Text>
            <Button title="Retry" onPress={fetchAll} />
            <Button title="Go Back" onPress={() => navigation.goBack()} />
        </View>
    );
  }

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Budget for {eventName}</Text>

      <View style={{ padding: 10, backgroundColor: '#fff', borderRadius: 6, marginBottom: 10 }}>
        <Text style={styles.summaryText}>Overall Budget</Text>
        <TextInput
          style={[styles.input]}
          placeholder="Enter total budget"
          value={totalBudget}
          onChangeText={setTotalBudget}
          keyboardType="numeric"
        />
        <Text style={styles.summaryText}>Spent: ${Number(summary.totalSpent || 0).toFixed(2)} / ${Number(totalBudget || 0).toFixed(2)}</Text>
        <ProgressBar progress={Math.min(1, (Number(summary.totalSpent||0) / Math.max(1, Number(totalBudget||0))))} color="#007bff" style={{ height: 8, borderRadius: 4 }} />
        <Text style={{ color: '#6c757d', marginTop: 4 }}>{(Number(totalBudget||0) > 0) ? `${Math.round((Number(summary.totalSpent||0)/Number(totalBudget||0))*100)}% of budget used` : 'Set a total budget to track progress'}</Text>
        <View style={{ height: 8 }} />
        <Button title="Save Budget" onPress={saveTotalBudget} />
      </View>

      <View style={styles.summaryContainer}>
          <Text style={styles.summaryText}>Total Spent: ${Number(summary.totalSpent || 0).toFixed(2)}</Text>
          {summary.byCategory?.map((row) => (
            <Text key={row._id} style={styles.summaryText}>{row._id}: ${Number(row.total || 0).toFixed(2)}</Text>
          ))}
      </View>
      
      <View style={{ alignItems: 'center', marginBottom: 10 }}>
        {summary.byCategory?.length > 0 && (
          <VictoryPie
            data={summary.byCategory.map((r) => ({ x: r._id, y: r.total }))}
            colorScale={["#4e79a7", "#f28e2b", "#e15759", "#76b7b2", "#59a14f", "#edc948", "#b07aa1"]}
            innerRadius={50}
            labelRadius={({ innerRadius }) => innerRadius + 20}
            style={{ labels: { fontSize: 12 } }}
            height={220}
            width={320}
          />
        )}
      </View>

      <Text style={styles.sectionTitle}>Expenses</Text>
      <View style={{ flexDirection:'row', justifyContent:'space-between', marginBottom:8 }}>
        <Button title={`Category: ${categoryFilter}`} onPress={() => setCategoryFilter(categoryFilter === 'All' ? 'Venue' : categoryFilter === 'Venue' ? 'Catering' : categoryFilter === 'Catering' ? 'Decor' : categoryFilter === 'Decor' ? 'Entertainment' : categoryFilter === 'Entertainment' ? 'Other' : 'All')} />
        <Button title={`Sort: ${sortKey}`} onPress={() => setSortKey(sortKey === 'amount' ? 'status' : 'amount')} />
      </View>
      <FlatList
        data={filteredExpenses}
        renderItem={({ item }) => <ExpenseRow item={item} />}
        keyExtractor={(item) => item._id.toString()}
        initialNumToRender={10}
        getItemLayout={(_d, i) => ({ length: 72, offset: 72 * i, index: i })}
        ListEmptyComponent={<Text style={styles.centeredMessage}>No expenses added yet.</Text>}
        style={styles.list}
        accessibilityLabel="Expenses List"
        accessibilityRole="list"
      />

      <Button title="Add New Expense" onPress={openAddModal} accessibilityLabel="Add New Expense Button" testID="addNewExpenseButton"/>

      <Modal
        animationType="slide"
        transparent={false}
        visible={isModalVisible}
        onRequestClose={() => setIsModalVisible(false)}>
        <View style={styles.modalCenteredView}>
          <Formik
            key={editingExpense?._id || 'new-expense'}
            initialValues={currentInitialValues}
            validationSchema={ExpenseSchema}
            onSubmit={handleSaveExpense}
            enableReinitialize={true}
          >
            {({ handleChange, handleBlur, handleSubmit, values, errors, touched, isSubmitting, setFieldValue, status }) => (
              <ScrollView contentContainerStyle={styles.modalScrollViewContainer} keyboardShouldPersistTaps="handled">
                <View style={styles.modalView}>
                  <Text style={styles.modalTitle}>{editingExpense ? 'Edit Expense' : 'Add Expense'}</Text>
                  
                  <Text style={styles.label}>Description *</Text>
                  <TextInput 
                      style={[styles.input, touched.description && errors.description ? styles.inputError : null]}
                      placeholder="Description *" 
                      value={values.description}
                      onChangeText={handleChange('description')}
                      onBlur={handleBlur('description')}
                  />
                  {touched.description && errors.description && <Text style={styles.errorTextInline}>{errors.description}</Text>}

                  <OptionSelect
                    label="Category *"
                    value={values.category || 'Other'}
                    options={expenseCategories}
                    onChange={(v) => setFieldValue('category', v)}
                  />
                  {touched.category && errors.category && <Text style={styles.errorTextInline}>{errors.category}</Text>}

                  <Text style={styles.label}>Estimated Amount</Text>
                  <TextInput 
                      style={[styles.input, touched.estimatedAmount && errors.estimatedAmount ? styles.inputError : null]}
                      placeholder="Estimated Amount"
                      value={values.estimatedAmount}
                      onChangeText={handleChange('estimatedAmount')}
                      onBlur={handleBlur('estimatedAmount')}
                      keyboardType="numeric"
                  />
                   {touched.estimatedAmount && errors.estimatedAmount && <Text style={styles.errorTextInline}>{errors.estimatedAmount}</Text>}

                  <Text style={styles.label}>Actual Amount</Text>
                  <TextInput 
                      style={[styles.input, touched.actualAmount && errors.actualAmount ? styles.inputError : null]}
                      placeholder="Actual Amount"
                      value={values.actualAmount}
                      onChangeText={handleChange('actualAmount')}
                      onBlur={handleBlur('actualAmount')}
                      keyboardType="numeric"
                  />
                  {touched.actualAmount && errors.actualAmount && <Text style={styles.errorTextInline}>{errors.actualAmount}</Text>}

                  <OptionSelect
                    label="Payment Status *"
                    value={values.paymentStatus || 'Unpaid'}
                    options={paymentOptions}
                    onChange={(v) => setFieldValue('paymentStatus', v)}
                  />
                  {touched.paymentStatus && errors.paymentStatus && <Text style={styles.errorTextInline}>{errors.paymentStatus}</Text>}

                  {status && <Text style={styles.errorText}>{status}</Text>}

                  <View style={styles.modalButtons}>
                    <Button 
                      title="Cancel" 
                      onPress={() => setIsModalVisible(false)} 
                      color="gray" 
                      disabled={isSubmitting} 
                      accessibilityLabel="Cancel Add/Edit Expense Button"
                    />
                    <View style={styles.modalButtonWithLoading}>
                        <Button 
                            title={isSubmitting ? 'Saving...' : (editingExpense ? 'Save Changes' : 'Add Expense')} 
                            onPress={handleSubmit} 
                            disabled={isSubmitting} 
                            accessibilityLabel={editingExpense ? 'Save Expense Changes Button' : 'Add Expense Button'}
                            testID={editingExpense ? 'saveExpenseButton' : 'addExpenseButton'}
                        />
                        {isSubmitting && <ActivityIndicator size="small" color="#0000ff" style={styles.activityIndicator} />}
                    </View>
                  </View>
                </View>
              </ScrollView>
            )}
          </Formik>
        </View>
      </Modal>
    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, padding: 10 },
  title: { fontSize: 20, fontWeight: 'bold', marginBottom: 10, textAlign: 'center' },
  summaryContainer: { marginBottom: 15, padding: 10, backgroundColor: '#eef', borderRadius: 5 },
  summaryText: { fontSize: 16, marginBottom: 5 },
  sectionTitle: { fontSize: 18, fontWeight: 'bold', marginTop: 10, marginBottom: 5 },
  list: { flexGrow: 0, marginBottom: 10 },
  expenseItem: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', backgroundColor: '#f9f9f9', padding: 10, marginBottom: 5, borderRadius: 5, borderWidth: 1, borderColor: '#eee' },
  expenseInfo: { flex: 1, marginRight: 10 },
  expenseDesc: { fontWeight: 'bold' },
  expenseActions: { flexDirection: 'row', alignItems: 'center' },
  deleteButton: { marginLeft: 10, padding: 5 },
  deleteButtonText: { color: 'red', fontSize: 18, fontWeight: 'bold' },
  errorText: { color: 'red', textAlign: 'center', marginBottom: 10 },
  centeredMessage: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: 20, textAlign: 'center' },
  modalCenteredView: { flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: '#fff' },
  modalScrollViewContainer: { flexGrow: 1, justifyContent: 'center', width: '100%' },
  modalView: { margin: 20, backgroundColor: 'white', borderRadius: 10, padding: 25, alignItems: 'center', shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.25, shadowRadius: 4, elevation: 5, width: '90%' },
  modalTitle: { fontSize: 18, fontWeight: 'bold', marginBottom: 15 },
  input: { height: 40, borderColor: 'gray', borderWidth: 1, marginBottom: 12, paddingHorizontal: 10, borderRadius: 5, width: '100%' },
  inputError: { borderColor: 'red' },
  errorTextInline: { color: 'red', marginBottom: 10, fontSize: 12, marginLeft: 2 },
  modalButtons: { flexDirection: 'row', justifyContent: 'space-around', marginTop: 20, width: '100%' },
  modalButtonWithLoading: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center' },
  activityIndicator: { marginLeft: 10 },
  label: { fontSize: 14, marginBottom: 5, fontWeight: '500', alignSelf: 'flex-start' },
  select: { height: 48, borderWidth: 1, borderColor: 'gray', borderRadius: 5, width: '100%', paddingHorizontal: 10, marginBottom: 12, backgroundColor: 'white', flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  selectText: { fontSize: 16, color: '#333' },
  selectModalContainer: { flex: 1, paddingTop: 40, paddingHorizontal: 20, backgroundColor: 'white' },
  selectOption: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingVertical: 14, borderBottomWidth: 1, borderBottomColor: '#eee' },
  optionText: { fontSize: 16, color: '#333' },
  optionTextSelected: { color: '#007bff', fontWeight: '600' },
});

export default BudgetScreen; 