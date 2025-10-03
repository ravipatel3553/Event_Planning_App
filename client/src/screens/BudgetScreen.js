import React, { useState, useEffect, useCallback, useRef } from 'react';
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
import { Picker as NativePicker } from '@react-native-picker/picker';
import { Formik } from 'formik';
import * as Yup from 'yup';

const ExpenseSchema = Yup.object().shape({
  description: Yup.string().required('Description is required'),
  category: Yup.string().required('Category is required'),
  estimatedAmount: Yup.number().typeError('Estimated amount must be a number').min(0, 'Amount cannot be negative'),
  actualAmount: Yup.number().typeError('Actual amount must be a number or empty').nullable().min(0, 'Amount cannot be negative'),
});

const BudgetScreen = () => {
  const navigation = useNavigation();
  const route = useRoute();
  const { eventId, eventName } = route.params;

  const [summary, setSummary] = useState({ totalSpent: 0, byCategory: [] });
  const [expenses, setExpenses] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);
  const [isModalVisible, setIsModalVisible] = useState(false);
  const [editingExpense, setEditingExpense] = useState(null);
  const formikRef = useRef();

  const expenseCategories = ['Venue', 'Catering', 'Decor', 'Entertainment', 'Other'];

  const fetchAll = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const [sumRes, list] = await Promise.all([
        budgetService.getBudget(eventId),
        budgetService.listExpenses(eventId),
      ]);
      setSummary(sumRes);
      setExpenses(list);
    } catch (err) {
      setError(err.message || 'Failed to fetch budget.');
      setSummary({ totalSpent: 0, byCategory: [] });
      setExpenses([]);
    } finally {
      setIsLoading(false);
    }
  }, [eventId]);

  useFocusEffect(fetchAll);

  const initialExpenseValues = {
    description: '',
    category: 'Other',
    estimatedAmount: '',
    actualAmount: '',
  };

  const openAddModal = () => {
    setEditingExpense(null);
    formikRef.current?.resetForm({ values: initialExpenseValues });
    setIsModalVisible(true);
  };

  const openEditModal = (expense) => {
    setEditingExpense(expense);
    formikRef.current?.setValues({
      description: expense.description,
      category: expense.category,
      estimatedAmount: expense.estimatedAmount?.toString() ?? '',
      actualAmount: expense.actualAmount?.toString() ?? '',
    });
    setIsModalVisible(true);
  };

  const handleSaveExpense = async (values, { setSubmitting, setStatus }) => {
    setStatus(null);
    const payload = {
      description: values.description,
      category: values.category,
      estimatedAmount: values.estimatedAmount ? parseFloat(values.estimatedAmount) : undefined,
      actualAmount: values.actualAmount ? parseFloat(values.actualAmount) : undefined,
    };

    try {
      if (editingExpense && editingExpense._id) {
        await budgetService.updateExpense(eventId, editingExpense._id, payload);
      } else {
        await budgetService.addExpense(eventId, payload);
      }
      setIsModalVisible(false);
      fetchAll();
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
            await budgetService.deleteExpense(eventId, expenseId);
            fetchAll();
          } catch (err) {
            Alert.alert('Error', err.message || 'An error occurred.');
          }
        },
        style: 'destructive',
      },
    ]);
  };

  const renderExpenseItem = ({ item }) => (
    <View style={styles.expenseItem}>
      <View style={styles.expenseInfo}>
        <Text style={styles.expenseDesc}>{item.description} ({item.category})</Text>
        <Text>Est: ${Number(item.estimatedAmount || 0).toFixed(2)} | Actual: ${Number(item.actualAmount || 0).toFixed(2)}</Text>
      </View>
      <View style={styles.expenseActions}>
          <Button title="Edit" onPress={() => openEditModal(item)} />
          <TouchableOpacity onPress={() => handleDeleteExpense(item._id)} style={styles.deleteButton}>
              <Text style={styles.deleteButtonText}>X</Text>
          </TouchableOpacity>
      </View>
    </View>
  );

  if (isLoading) {
    return <View style={styles.centeredMessage}><ActivityIndicator size="large" color="#0000ff" /></View>;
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

      <View style={styles.summaryContainer}>
          <Text style={styles.summaryText}>Total Spent: ${Number(summary.totalSpent || 0).toFixed(2)}</Text>
          {summary.byCategory?.map((row) => (
            <Text key={row._id} style={styles.summaryText}>{row._id}: ${Number(row.total || 0).toFixed(2)}</Text>
          ))}
      </View>
      
      <Text style={styles.sectionTitle}>Expenses</Text>
      <FlatList
        data={expenses}
        renderItem={renderExpenseItem}
        keyExtractor={(item) => item._id.toString()}
        ListEmptyComponent={<Text style={styles.centeredMessage}>No expenses added yet.</Text>}
        style={styles.list}
      />

      <Button title="Add New Expense" onPress={openAddModal} accessibilityLabel="Add New Expense Button"/>

      <Modal
        animationType="slide"
        transparent={true}
        visible={isModalVisible}
        onRequestClose={() => setIsModalVisible(false)}>
        <View style={styles.modalCenteredView}>
          <Formik
            innerRef={formikRef}
            initialValues={initialExpenseValues}
            validationSchema={ExpenseSchema}
            onSubmit={handleSaveExpense}
            enableReinitialize={false}
          >
            {({ handleChange, handleBlur, handleSubmit, values, errors, touched, isSubmitting, setFieldValue, status }) => (
              <ScrollView contentContainerStyle={styles.modalScrollViewContainer}>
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

                  <Text style={styles.label}>Category *</Text>
                  <View style={[styles.pickerContainer, touched.category && errors.category ? styles.inputError : null]}>
                      <NativePicker
                          selectedValue={values.category}
                          onValueChange={(itemValue) => setFieldValue('category', itemValue)}
                          style={styles.picker}
                          >
                          {expenseCategories.map(cat => <NativePicker.Item key={cat} label={cat} value={cat} />)}
                      </NativePicker>
                  </View>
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
  modalCenteredView: { flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: 'rgba(0,0,0,0.5)' },
  modalScrollViewContainer: { flexGrow: 1, justifyContent: 'center', width: '100%' },
  modalView: { margin: 20, backgroundColor: 'white', borderRadius: 10, padding: 25, alignItems: 'center', shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.25, shadowRadius: 4, elevation: 5, width: '90%' },
  modalTitle: { fontSize: 18, fontWeight: 'bold', marginBottom: 15 },
  input: { height: 40, borderColor: 'gray', borderWidth: 1, marginBottom: 12, paddingHorizontal: 10, borderRadius: 5, width: '100%' },
  pickerContainer: { borderColor: 'gray', borderWidth: 1, borderRadius: 5, marginBottom: 12, backgroundColor: 'white', width: '100%', height: 50, justifyContent: 'center' },
  picker: { height: 50 },
  inputError: { borderColor: 'red' },
  errorTextInline: { color: 'red', marginBottom: 10, fontSize: 12, marginLeft: 2 },
  modalButtons: { flexDirection: 'row', justifyContent: 'space-around', marginTop: 20, width: '100%' },
  modalButtonWithLoading: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center' },
  activityIndicator: { marginLeft: 10 },
});

export default BudgetScreen; 