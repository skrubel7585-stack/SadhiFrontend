import { View, Text, StyleSheet, TextInput, TouchableOpacity, KeyboardAvoidingView, Platform, ScrollView, ActivityIndicator, Alert, ImageBackground, Dimensions, Animated, Modal } from 'react-native';
import { useState, useRef, useEffect } from 'react';
import { router } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import AsyncStorage from '@react-native-async-storage/async-storage';
import axios from 'axios';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import RazorpayCheckout from 'react-native-razorpay';

const { width, height } = Dimensions.get('window');

export default function RegisterScreen() {
  const [currentStep, setCurrentStep] = useState(1);
  const [loading, setLoading] = useState(false);
  const [paymentLoading, setPaymentLoading] = useState(false);
  const [errors, setErrors] = useState({});
  const [showPicker, setShowPicker] = useState(false);
  const [activePicker, setActivePicker] = useState('');
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [paymentCompleted, setPaymentCompleted] = useState(false);
  const [paymentId, setPaymentId] = useState('');
  
  const [tempDay, setTempDay] = useState('');
  const [tempMonth, setTempMonth] = useState('');
  const [tempYear, setTempYear] = useState('');
  
  const [formData, setFormData] = useState({
    name: '', email: '', mobileNumber: '', password: '', confirmPassword: '',
    gender: '', lookingFor: '', dateOfBirth: '', religion: '', caste: '', motherTongue: '',
    maritalStatus: 'Never Married',
    education: { highestDegree: '', institution: '', fieldOfStudy: '' },
    occupation: '', annualIncome: '',
    address: { city: '', state: '', country: 'India' },
    height: '', diet: '', smoking: 'Never', drinking: 'Never', about: '',
    partnerPreferences: { minAge: 21, maxAge: 35, preferredReligion: '', preferredLocation: '' },
  });

  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  const API_URL = 'https://sadhibalabackend.onrender.com/api';

  const fadeAnim = useRef(new Animated.Value(0)).current;
  const slideAnim = useRef(new Animated.Value(50)).current;

  useEffect(() => {
    Animated.parallel([
      Animated.timing(fadeAnim, { toValue: 1, duration: 600, useNativeDriver: true }),
      Animated.timing(slideAnim, { toValue: 0, duration: 500, useNativeDriver: true }),
    ]).start();
  }, [currentStep]);

  const genderOptions = ['male', 'female'];
  const lookingForOptions = ['male', 'female'];
  const religionOptions = ['Hindu', 'Muslim', 'Christian', 'Sikh', 'Buddhist', 'Jain', 'Other'];
  const occupationOptions = ['Government Job', 'Private Job', 'Business', 'Self Employed', 'Student', 'Homemaker', 'Not Working', 'Other'];
  const incomeOptions = ['Below 1 Lakh', '1-3 Lakhs', '3-5 Lakhs', '5-10 Lakhs', '10-20 Lakhs', '20-50 Lakhs', 'Above 50 Lakhs'];
  const heightOptions = ['Below 140cm', '140-150cm', '150-160cm', '160-170cm', '170-180cm', '180-190cm', 'Above 190cm'];
  const dietOptions = ['Vegetarian', 'Non-Vegetarian', 'Eggetarian', 'Vegan'];
  const habitOptions = ['Never', 'Occasionally', 'Regularly'];
  const maritalStatusOptions = ['Never Married', 'Divorced', 'Widowed'];
  const educationOptions = ['High School', 'Bachelor\'s Degree', 'Master\'s Degree', 'PhD', 'Diploma', 'Other'];

  const updateFormData = (field, value) => setFormData(prev => ({ ...prev, [field]: value }));
  const updateNestedFormData = (parent, field, value) => setFormData(prev => ({ ...prev, [parent]: { ...prev[parent], [field]: value } }));

  const openPickerModal = (field) => { setActivePicker(field); setShowPicker(true); };
  const selectPickerValue = (value) => { updateFormData(activePicker, value); setShowPicker(false); setActivePicker(''); };

  const openDatePickerModal = () => {
    if (formData.dateOfBirth) {
      const parts = formData.dateOfBirth.split('-');
      if (parts.length === 3) { setTempYear(parts[0]); setTempMonth(parts[1]); setTempDay(parts[2]); }
    } else { setTempDay(''); setTempMonth(''); setTempYear(''); }
    setShowDatePicker(true);
  };

  const formatDate = (day, month, year) => {
    if (day && month && year) return `${year}-${month.padStart(2, '0')}-${day.padStart(2, '0')}`;
    return '';
  };

  const saveDate = () => {
    if (tempDay && tempMonth && tempYear) {
      const dayNum = parseInt(tempDay), monthNum = parseInt(tempMonth), yearNum = parseInt(tempYear);
      if (dayNum >= 1 && dayNum <= 31 && monthNum >= 1 && monthNum <= 12 && yearNum >= 1900 && yearNum <= new Date().getFullYear()) {
        updateFormData('dateOfBirth', formatDate(tempDay, tempMonth, tempYear));
        setShowDatePicker(false);
        const age = calculateAge(formatDate(tempDay, tempMonth, tempYear));
        if (age < 18) setErrors(prev => ({ ...prev, dateOfBirth: 'You must be at least 18 years old' }));
        else setErrors(prev => ({ ...prev, dateOfBirth: '' }));
      } else Alert.alert('Invalid Date', 'Please enter a valid date');
    } else Alert.alert('Incomplete', 'Please enter day, month and year');
  };

  const calculateAge = (dob) => {
    const today = new Date(), birthDate = new Date(dob);
    let age = today.getFullYear() - birthDate.getFullYear();
    const monthDiff = today.getMonth() - birthDate.getMonth();
    if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < birthDate.getDate())) age--;
    return age;
  };

  // ✅ Fixed Payment Handler
  const handlePayment = () => {
    if (!formData.email || !formData.mobileNumber || !formData.name) {
      Alert.alert('Error', 'Please fill all required fields before payment');
      return;
    }
    
    setPaymentLoading(true);
    
    var options = {
      description: 'Matrimonial App Registration Fee',
      image: 'https://your-logo-url.com/logo.png',
      currency: 'INR',
      key: 'rzp_test_mYFRQUddrXZ4Uv',
      amount: '9900',
      name: 'SoulMate Matrimony',
      prefill: {
        email: formData.email,
        contact: formData.mobileNumber,
        name: formData.name,
      },
      theme: { color: '#FF6B6B' },
      modal: {
        ondismiss: () => setPaymentLoading(false)
      }
    };
    
    RazorpayCheckout.open(options)
      .then((data) => {
        setPaymentId(data.razorpay_payment_id);
        setPaymentCompleted(true);
        setPaymentLoading(false);
        Alert.alert(
          'Payment Successful!', 
          'Your payment of ₹99 has been completed successfully.',
          [{ text: 'Continue Registration', onPress: () => setCurrentStep(7) }]
        );
      })
      .catch((error) => {
        setPaymentLoading(false);
        Alert.alert('Payment Failed', error.description || 'Payment was unsuccessful. Please try again.');
      });
  };

  // ✅ Skip payment for testing
  const handleSkipPayment = () => {
    Alert.alert(
      'Skip Payment (Test Mode)',
      'This will register without payment. Use only for testing.',
      [
        { text: 'Cancel', style: 'cancel' },
        { 
          text: 'Skip & Register', 
          onPress: () => {
            setPaymentCompleted(true);
            setPaymentId('TEST_MODE_SKIP');
            handleRegister();
          }
        }
      ]
    );
  };

  const validateStep1 = () => {
    let newErrors = {};
    if (!formData.name) newErrors.name = 'Full name is required';
    if (!formData.email) newErrors.email = 'Email is required';
    else if (!/\S+@\S+\.\S+/.test(formData.email)) newErrors.email = 'Enter a valid email';
    if (!formData.mobileNumber) newErrors.mobileNumber = 'Mobile number is required';
    else if (!/^[0-9]{10}$/.test(formData.mobileNumber)) newErrors.mobileNumber = 'Enter a valid 10-digit number';
    if (!formData.password) newErrors.password = 'Password is required';
    else if (formData.password.length < 6) newErrors.password = 'Password must be at least 6 characters';
    if (formData.password !== formData.confirmPassword) newErrors.confirmPassword = 'Passwords do not match';
    if (!formData.gender) newErrors.gender = 'Please select gender';
    if (!formData.lookingFor) newErrors.lookingFor = 'Please select who you are looking for';
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const validateStep2 = () => {
    let newErrors = {};
    if (!formData.dateOfBirth) newErrors.dateOfBirth = 'Date of birth is required';
    if (!formData.religion) newErrors.religion = 'Religion is required';
    if (!formData.motherTongue) newErrors.motherTongue = 'Mother tongue is required';
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const validateStep3 = () => {
    let newErrors = {};
    if (!formData.education.highestDegree) newErrors.highestDegree = 'Education is required';
    if (!formData.occupation) newErrors.occupation = 'Occupation is required';
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const validateStep4 = () => {
    let newErrors = {};
    if (!formData.address.city) newErrors.city = 'City is required';
    if (!formData.address.state) newErrors.state = 'State is required';
    if (!formData.height) newErrors.height = 'Height is required';
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const validateStep5 = () => true;

  const handleNext = () => {
    let isValid = false;
    if (currentStep === 1) isValid = validateStep1();
    else if (currentStep === 2) isValid = validateStep2();
    else if (currentStep === 3) isValid = validateStep3();
    else if (currentStep === 4) isValid = validateStep4();
    else if (currentStep === 5) isValid = validateStep5();
    
    if (isValid && currentStep < 6) setCurrentStep(currentStep + 1);
    else if (!isValid) Alert.alert('Error', 'Please fill all required fields');
  };

  const handleBack = () => { if (currentStep > 1) setCurrentStep(currentStep - 1); };

  const handleRegister = async () => {
    setLoading(true);
    try {
      const response = await axios.post(`${API_URL}/auth/register`, { ...formData, paymentId, paymentAmount: 99 }, { timeout: 15000 });
      if (response.data.success) {
        Alert.alert('Success!', 'Account created successfully. Please login.', [{ text: 'Go to Login', onPress: () => router.push('/(auth)/login') }]);
      } else {
        Alert.alert('Error', response.data.message || 'Registration failed');
      }
    } catch (error) {
      Alert.alert('Error', error.response?.data?.message || 'Registration failed');
    } finally { setLoading(false); }
  };

  // ✅ Render Step 1
  const renderStep1 = () => (
    <View style={styles.stepContainer}>
      <Text style={styles.stepTitle}>Create Your Account</Text>
      <Text style={styles.stepSubtitle}>Let's get started with basic information</Text>
      <View style={styles.inputGroup}><Text style={styles.inputLabel}>Full Name *</Text><TextInput style={[styles.input, errors.name && styles.inputError]} placeholder="Enter your full name" placeholderTextColor="rgba(255,255,255,0.5)" value={formData.name} onChangeText={(text) => updateFormData('name', text)} />{errors.name && <Text style={styles.errorText}>{errors.name}</Text>}</View>
      <View style={styles.inputGroup}><Text style={styles.inputLabel}>Email Address *</Text><TextInput style={[styles.input, errors.email && styles.inputError]} placeholder="you@example.com" placeholderTextColor="rgba(255,255,255,0.5)" keyboardType="email-address" autoCapitalize="none" value={formData.email} onChangeText={(text) => updateFormData('email', text)} />{errors.email && <Text style={styles.errorText}>{errors.email}</Text>}</View>
      <View style={styles.inputGroup}><Text style={styles.inputLabel}>Mobile Number *</Text><TextInput style={[styles.input, errors.mobileNumber && styles.inputError]} placeholder="9876543210" placeholderTextColor="rgba(255,255,255,0.5)" keyboardType="phone-pad" maxLength={10} value={formData.mobileNumber} onChangeText={(text) => updateFormData('mobileNumber', text)} />{errors.mobileNumber && <Text style={styles.errorText}>{errors.mobileNumber}</Text>}</View>
      <View style={styles.inputGroup}><Text style={styles.inputLabel}>Password *</Text><View style={[styles.inputWrapper, errors.password && styles.inputError]}><TextInput style={styles.input} placeholder="Create a password" placeholderTextColor="rgba(255,255,255,0.5)" secureTextEntry={!showPassword} value={formData.password} onChangeText={(text) => updateFormData('password', text)} /><TouchableOpacity onPress={() => setShowPassword(!showPassword)}><Text style={styles.eyeIcon}>{showPassword ? '👁️' : '👁️‍🗨️'}</Text></TouchableOpacity></View>{errors.password && <Text style={styles.errorText}>{errors.password}</Text>}</View>
      <View style={styles.inputGroup}><Text style={styles.inputLabel}>Confirm Password *</Text><View style={[styles.inputWrapper, errors.confirmPassword && styles.inputError]}><TextInput style={styles.input} placeholder="Confirm your password" placeholderTextColor="rgba(255,255,255,0.5)" secureTextEntry={!showConfirmPassword} value={formData.confirmPassword} onChangeText={(text) => updateFormData('confirmPassword', text)} /><TouchableOpacity onPress={() => setShowConfirmPassword(!showConfirmPassword)}><Text style={styles.eyeIcon}>{showConfirmPassword ? '👁️' : '👁️‍🗨️'}</Text></TouchableOpacity></View>{errors.confirmPassword && <Text style={styles.errorText}>{errors.confirmPassword}</Text>}</View>
      <View style={styles.rowContainer}><View style={[styles.inputGroup, { flex: 1, marginRight: 10 }]}><Text style={styles.inputLabel}>Gender *</Text><TouchableOpacity style={styles.pickerButton} onPress={() => openPickerModal('gender')}><Text style={formData.gender ? styles.pickerButtonText : styles.pickerButtonPlaceholder}>{formData.gender === 'male' ? 'Male' : formData.gender === 'female' ? 'Female' : 'Select Gender'}</Text></TouchableOpacity>{errors.gender && <Text style={styles.errorText}>{errors.gender}</Text>}</View><View style={[styles.inputGroup, { flex: 1 }]}><Text style={styles.inputLabel}>Looking For *</Text><TouchableOpacity style={styles.pickerButton} onPress={() => openPickerModal('lookingFor')}><Text style={formData.lookingFor ? styles.pickerButtonText : styles.pickerButtonPlaceholder}>{formData.lookingFor === 'male' ? 'Male' : formData.lookingFor === 'female' ? 'Female' : 'Select'}</Text></TouchableOpacity>{errors.lookingFor && <Text style={styles.errorText}>{errors.lookingFor}</Text>}</View></View>
    </View>
  );

  // ✅ Render Step 2
  const renderStep2 = () => (
    <View style={styles.stepContainer}>
      <Text style={styles.stepTitle}>Personal Details</Text><Text style={styles.stepSubtitle}>Tell us more about yourself</Text>
      <View style={styles.inputGroup}><Text style={styles.inputLabel}>Date of Birth *</Text><TouchableOpacity style={[styles.pickerButton, errors.dateOfBirth && styles.inputError]} onPress={openDatePickerModal}><Text style={formData.dateOfBirth ? styles.pickerButtonText : styles.pickerButtonPlaceholder}>{formData.dateOfBirth || 'Select Date of Birth'}</Text></TouchableOpacity>{errors.dateOfBirth && <Text style={styles.errorText}>{errors.dateOfBirth}</Text>}</View>
      <View style={styles.rowContainer}><View style={[styles.inputGroup, { flex: 1, marginRight: 10 }]}><Text style={styles.inputLabel}>Religion *</Text><TouchableOpacity style={styles.pickerButton} onPress={() => openPickerModal('religion')}><Text style={formData.religion ? styles.pickerButtonText : styles.pickerButtonPlaceholder}>{formData.religion || 'Select Religion'}</Text></TouchableOpacity>{errors.religion && <Text style={styles.errorText}>{errors.religion}</Text>}</View><View style={[styles.inputGroup, { flex: 1 }]}><Text style={styles.inputLabel}>Caste</Text><TextInput style={styles.input} placeholder="Your caste" placeholderTextColor="rgba(255,255,255,0.5)" value={formData.caste} onChangeText={(text) => updateFormData('caste', text)} /></View></View>
      <View style={styles.rowContainer}><View style={[styles.inputGroup, { flex: 1, marginRight: 10 }]}><Text style={styles.inputLabel}>Mother Tongue *</Text><TextInput style={[styles.input, errors.motherTongue && styles.inputError]} placeholder="e.g., Bengali, Hindi" placeholderTextColor="rgba(255,255,255,0.5)" value={formData.motherTongue} onChangeText={(text) => updateFormData('motherTongue', text)} />{errors.motherTongue && <Text style={styles.errorText}>{errors.motherTongue}</Text>}</View><View style={[styles.inputGroup, { flex: 1 }]}><Text style={styles.inputLabel}>Marital Status</Text><TouchableOpacity style={styles.pickerButton} onPress={() => openPickerModal('maritalStatus')}><Text style={styles.pickerButtonText}>{formData.maritalStatus}</Text></TouchableOpacity></View></View>
    </View>
  );

  // ✅ Render Step 3
  const renderStep3 = () => (
    <View style={styles.stepContainer}>
      <Text style={styles.stepTitle}>Professional Details</Text><Text style={styles.stepSubtitle}>Your education and career information</Text>
      <View style={styles.inputGroup}><Text style={styles.inputLabel}>Highest Degree *</Text><TouchableOpacity style={[styles.pickerButton, errors.highestDegree && styles.inputError]} onPress={() => openPickerModal('education_highestDegree')}><Text style={formData.education.highestDegree ? styles.pickerButtonText : styles.pickerButtonPlaceholder}>{formData.education.highestDegree || 'Select Degree'}</Text></TouchableOpacity>{errors.highestDegree && <Text style={styles.errorText}>{errors.highestDegree}</Text>}</View>
      <View style={styles.inputGroup}><Text style={styles.inputLabel}>Institution</Text><TextInput style={styles.input} placeholder="University/College name" placeholderTextColor="rgba(255,255,255,0.5)" value={formData.education.institution} onChangeText={(text) => updateNestedFormData('education', 'institution', text)} /></View>
      <View style={styles.inputGroup}><Text style={styles.inputLabel}>Field of Study</Text><TextInput style={styles.input} placeholder="e.g., Engineering, Medicine" placeholderTextColor="rgba(255,255,255,0.5)" value={formData.education.fieldOfStudy} onChangeText={(text) => updateNestedFormData('education', 'fieldOfStudy', text)} /></View>
      <View style={styles.rowContainer}><View style={[styles.inputGroup, { flex: 1, marginRight: 10 }]}><Text style={styles.inputLabel}>Occupation *</Text><TouchableOpacity style={[styles.pickerButton, errors.occupation && styles.inputError]} onPress={() => openPickerModal('occupation')}><Text style={formData.occupation ? styles.pickerButtonText : styles.pickerButtonPlaceholder}>{formData.occupation || 'Select Occupation'}</Text></TouchableOpacity>{errors.occupation && <Text style={styles.errorText}>{errors.occupation}</Text>}</View><View style={[styles.inputGroup, { flex: 1 }]}><Text style={styles.inputLabel}>Annual Income</Text><TouchableOpacity style={styles.pickerButton} onPress={() => openPickerModal('annualIncome')}><Text style={formData.annualIncome ? styles.pickerButtonText : styles.pickerButtonPlaceholder}>{formData.annualIncome || 'Select Income'}</Text></TouchableOpacity></View></View>
    </View>
  );

  // ✅ Render Step 4
  const renderStep4 = () => (
    <View style={styles.stepContainer}>
      <Text style={styles.stepTitle}>Location & Lifestyle</Text><Text style={styles.stepSubtitle}>Where you live and your lifestyle choices</Text>
      <View style={styles.rowContainer}><View style={[styles.inputGroup, { flex: 1, marginRight: 10 }]}><Text style={styles.inputLabel}>City *</Text><TextInput style={[styles.input, errors.city && styles.inputError]} placeholder="Your city" placeholderTextColor="rgba(255,255,255,0.5)" value={formData.address.city} onChangeText={(text) => updateNestedFormData('address', 'city', text)} />{errors.city && <Text style={styles.errorText}>{errors.city}</Text>}</View><View style={[styles.inputGroup, { flex: 1 }]}><Text style={styles.inputLabel}>State *</Text><TextInput style={[styles.input, errors.state && styles.inputError]} placeholder="Your state" placeholderTextColor="rgba(255,255,255,0.5)" value={formData.address.state} onChangeText={(text) => updateNestedFormData('address', 'state', text)} />{errors.state && <Text style={styles.errorText}>{errors.state}</Text>}</View></View>
      <View style={styles.inputGroup}><Text style={styles.inputLabel}>Height *</Text><TouchableOpacity style={[styles.pickerButton, errors.height && styles.inputError]} onPress={() => openPickerModal('height')}><Text style={formData.height ? styles.pickerButtonText : styles.pickerButtonPlaceholder}>{formData.height || 'Select Height'}</Text></TouchableOpacity>{errors.height && <Text style={styles.errorText}>{errors.height}</Text>}</View>
      <View style={styles.rowContainer}><View style={[styles.inputGroup, { flex: 1, marginRight: 10 }]}><Text style={styles.inputLabel}>Diet</Text><TouchableOpacity style={styles.pickerButton} onPress={() => openPickerModal('diet')}><Text style={formData.diet ? styles.pickerButtonText : styles.pickerButtonPlaceholder}>{formData.diet || 'Select Diet'}</Text></TouchableOpacity></View><View style={[styles.inputGroup, { flex: 1 }]}><Text style={styles.inputLabel}>Smoking</Text><TouchableOpacity style={styles.pickerButton} onPress={() => openPickerModal('smoking')}><Text style={styles.pickerButtonText}>{formData.smoking}</Text></TouchableOpacity></View></View>
      <View style={styles.inputGroup}><Text style={styles.inputLabel}>Drinking</Text><TouchableOpacity style={styles.pickerButton} onPress={() => openPickerModal('drinking')}><Text style={styles.pickerButtonText}>{formData.drinking}</Text></TouchableOpacity></View>
    </View>
  );

  // ✅ Render Step 5
  const renderStep5 = () => (
    <View style={styles.stepContainer}>
      <Text style={styles.stepTitle}>About You & Preferences</Text><Text style={styles.stepSubtitle}>Tell us about yourself and your partner preferences</Text>
      <View style={styles.inputGroup}><Text style={styles.inputLabel}>About Me</Text><TextInput style={[styles.input, styles.textArea]} placeholder="Write something about yourself..." placeholderTextColor="rgba(255,255,255,0.5)" multiline numberOfLines={4} value={formData.about} onChangeText={(text) => updateFormData('about', text)} /></View>
      <Text style={styles.sectionTitle}>Partner Preferences</Text>
      <View style={styles.rowContainer}><View style={[styles.inputGroup, { flex: 1, marginRight: 10 }]}><Text style={styles.inputLabel}>Min Age</Text><TextInput style={styles.input} placeholder="21" placeholderTextColor="rgba(255,255,255,0.5)" keyboardType="numeric" value={String(formData.partnerPreferences.minAge)} onChangeText={(text) => updateNestedFormData('partnerPreferences', 'minAge', parseInt(text) || 0)} /></View><View style={[styles.inputGroup, { flex: 1 }]}><Text style={styles.inputLabel}>Max Age</Text><TextInput style={styles.input} placeholder="35" placeholderTextColor="rgba(255,255,255,0.5)" keyboardType="numeric" value={String(formData.partnerPreferences.maxAge)} onChangeText={(text) => updateNestedFormData('partnerPreferences', 'maxAge', parseInt(text) || 0)} /></View></View>
      <View style={styles.inputGroup}><Text style={styles.inputLabel}>Preferred Religion</Text><TextInput style={styles.input} placeholder="Any specific religion?" placeholderTextColor="rgba(255,255,255,0.5)" value={formData.partnerPreferences.preferredReligion} onChangeText={(text) => updateNestedFormData('partnerPreferences', 'preferredReligion', text)} /></View>
      <View style={styles.inputGroup}><Text style={styles.inputLabel}>Preferred Location</Text><TextInput style={styles.input} placeholder="Preferred city/state" placeholderTextColor="rgba(255,255,255,0.5)" value={formData.partnerPreferences.preferredLocation} onChangeText={(text) => updateNestedFormData('partnerPreferences', 'preferredLocation', text)} /></View>
    </View>
  );

  // ✅ Render Step 6 - Payment (with skip button)
  const renderStep6 = () => (
    <View style={styles.stepContainer}>
      <Text style={styles.stepTitle}>Complete Payment</Text>
      <Text style={styles.stepSubtitle}>Pay ₹99 to complete registration</Text>
      <View style={styles.paymentCard}>
        <View style={styles.paymentHeader}><Text style={styles.paymentEmoji}>💎</Text><Text style={styles.paymentTitle}>Premium Registration</Text></View>
        <View style={styles.pricingContainer}><Text style={styles.originalPrice}>₹499</Text><Text style={styles.discountedPrice}>₹99</Text><Text style={styles.saveText}>Save 80%</Text></View>
        <View style={styles.benefitsList}>
          <View style={styles.benefitItem}><Ionicons name="checkmark-circle" size={20} color="#4CAF50" /><Text style={styles.benefitText}>Lifetime Access</Text></View>
          <View style={styles.benefitItem}><Ionicons name="checkmark-circle" size={20} color="#4CAF50" /><Text style={styles.benefitText}>Unlimited Matches</Text></View>
          <View style={styles.benefitItem}><Ionicons name="checkmark-circle" size={20} color="#4CAF50" /><Text style={styles.benefitText}>Priority Support</Text></View>
          <View style={styles.benefitItem}><Ionicons name="checkmark-circle" size={20} color="#4CAF50" /><Text style={styles.benefitText}>Verified Profile Badge</Text></View>
        </View>
        {paymentCompleted ? (
          <View style={styles.paymentSuccess}>
            <Ionicons name="checkmark-circle" size={50} color="#4CAF50" />
            <Text style={styles.paymentSuccessText}>Payment Successful!</Text>
            <Text style={styles.paymentSuccessSubtext}>Payment ID: {paymentId}</Text>
          </View>
        ) : (
          <>
            <TouchableOpacity style={styles.payButton} onPress={handlePayment} disabled={paymentLoading}>
              <LinearGradient colors={['#FF6B6B', '#FF8E8E']} style={styles.payGradient}>
                {paymentLoading ? <ActivityIndicator color="#fff" size="small" /> : <Text style={styles.payButtonText}>Pay ₹99 & Register</Text>}
              </LinearGradient>
            </TouchableOpacity>
            <TouchableOpacity style={styles.skipButton} onPress={handleSkipPayment}>
              <Text style={styles.skipButtonText}>Skip Payment (Test Mode)</Text>
            </TouchableOpacity>
          </>
        )}
      </View>
    </View>
  );

  const renderStepIndicator = () => (
    <View style={styles.stepIndicatorContainer}>
      {[1, 2, 3, 4, 5, 6].map((step) => (
        <View key={step} style={styles.stepWrapper}>
          <View style={[styles.stepCircle, currentStep >= step && styles.stepCircleActive]}>
            <Text style={[styles.stepNumber, currentStep >= step && styles.stepNumberActive]}>{currentStep > step ? '✓' : step}</Text>
          </View>
          {step < 6 && <View style={[styles.stepLine, currentStep > step && styles.stepLineActive]} />}
        </View>
      ))}
    </View>
  );

  return (
    <ImageBackground source={{ uri: 'https://images.unsplash.com/photo-1490730141103-6cac27aaab94?w=1080&h=1920&fit=crop' }} style={styles.backgroundImage}>
      <LinearGradient colors={['rgba(0,0,0,0.3)', 'rgba(0,0,0,0.7)', 'rgba(0,0,0,0.85)']} style={styles.gradientOverlay}>
        <StatusBar style="light" />
        <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'} style={styles.container}>
          <ScrollView contentContainerStyle={styles.scrollContainer} showsVerticalScrollIndicator={false}>
            <View style={styles.header}><Text style={styles.headerTitle}>Create Account</Text><Text style={styles.headerSubtitle}>Join our matrimonial community</Text></View>
            {renderStepIndicator()}
            <Animated.View style={[styles.formContent, { opacity: fadeAnim, transform: [{ translateY: slideAnim }] }]}>
              {currentStep === 1 && renderStep1()}
              {currentStep === 2 && renderStep2()}
              {currentStep === 3 && renderStep3()}
              {currentStep === 4 && renderStep4()}
              {currentStep === 5 && renderStep5()}
              {currentStep === 6 && renderStep6()}
              
              <View style={styles.buttonContainer}>
                {currentStep > 1 && currentStep < 7 && (
                  <TouchableOpacity style={styles.backButton} onPress={handleBack}>
                    <LinearGradient colors={['rgba(255,255,255,0.2)', 'rgba(255,255,255,0.1)']} style={styles.backGradient}>
                      <Text style={styles.backButtonText}>Back</Text>
                    </LinearGradient>
                  </TouchableOpacity>
                )}
                
                {currentStep < 6 ? (
                  <TouchableOpacity style={styles.nextButton} onPress={handleNext}>
                    <LinearGradient colors={['#FF6B6B', '#FF8E8E']} style={styles.nextGradient}>
                      <Text style={styles.nextButtonText}>Continue</Text>
                    </LinearGradient>
                  </TouchableOpacity>
                ) : currentStep === 6 && (
                  <TouchableOpacity 
                    style={styles.registerButton} 
                    onPress={paymentCompleted ? handleRegister : null} 
                    disabled={loading}
                  >
                    <LinearGradient colors={['#FF6B6B', '#FF8E8E']} style={styles.registerGradient}>
                      {loading ? <ActivityIndicator color="#fff" size="small" /> : <Text style={styles.registerButtonText}>Complete Registration</Text>}
                    </LinearGradient>
                  </TouchableOpacity>
                )}
              </View>
            </Animated.View>
            <View style={styles.loginContainer}><Text style={styles.loginText}>Already have an account? </Text><TouchableOpacity onPress={() => router.push('/(auth)/login')}><Text style={styles.loginLink}>Sign In</Text></TouchableOpacity></View>
          </ScrollView>
        </KeyboardAvoidingView>

        {/* Date Picker Modal */}
        <Modal visible={showDatePicker} transparent animationType="slide">
          <View style={styles.modalOverlay}>
            <View style={styles.modalContent}>
              <Text style={styles.modalTitle}>Select Date of Birth</Text>
              <View style={styles.datePickerRow}>
                <View style={styles.datePickerColumn}><Text style={styles.dateLabel}>Day</Text><TextInput style={styles.dateInput} placeholder="DD" placeholderTextColor="#999" keyboardType="numeric" maxLength={2} value={tempDay} onChangeText={setTempDay} /></View>
                <View style={styles.datePickerColumn}><Text style={styles.dateLabel}>Month</Text><TextInput style={styles.dateInput} placeholder="MM" placeholderTextColor="#999" keyboardType="numeric" maxLength={2} value={tempMonth} onChangeText={setTempMonth} /></View>
                <View style={styles.datePickerColumn}><Text style={styles.dateLabel}>Year</Text><TextInput style={styles.dateInput} placeholder="YYYY" placeholderTextColor="#999" keyboardType="numeric" maxLength={4} value={tempYear} onChangeText={setTempYear} /></View>
              </View>
              <View style={styles.datePickerButtons}>
                <TouchableOpacity style={styles.dateCancelButton} onPress={() => setShowDatePicker(false)}><Text style={styles.dateCancelText}>Cancel</Text></TouchableOpacity>
                <TouchableOpacity style={styles.dateSaveButton} onPress={saveDate}><Text style={styles.dateSaveText}>Save</Text></TouchableOpacity>
              </View>
            </View>
          </View>
        </Modal>

        {/* Picker Modal */}
        <Modal visible={showPicker} transparent animationType="slide">
          <View style={styles.modalOverlay}>
            <View style={styles.modalContent}>
              <Text style={styles.modalTitle}>Select Option</Text>
              <ScrollView style={styles.modalScroll}>
                {activePicker === 'gender' && genderOptions.map(option => (<TouchableOpacity key={option} style={styles.modalOption} onPress={() => selectPickerValue(option)}><Text style={styles.modalOptionText}>{option === 'male' ? 'Male' : 'Female'}</Text></TouchableOpacity>))}
                {activePicker === 'lookingFor' && lookingForOptions.map(option => (<TouchableOpacity key={option} style={styles.modalOption} onPress={() => selectPickerValue(option)}><Text style={styles.modalOptionText}>{option === 'male' ? 'Male' : 'Female'}</Text></TouchableOpacity>))}
                {activePicker === 'religion' && religionOptions.map(option => (<TouchableOpacity key={option} style={styles.modalOption} onPress={() => selectPickerValue(option)}><Text style={styles.modalOptionText}>{option}</Text></TouchableOpacity>))}
                {activePicker === 'occupation' && occupationOptions.map(option => (<TouchableOpacity key={option} style={styles.modalOption} onPress={() => selectPickerValue(option)}><Text style={styles.modalOptionText}>{option}</Text></TouchableOpacity>))}
                {activePicker === 'annualIncome' && incomeOptions.map(option => (<TouchableOpacity key={option} style={styles.modalOption} onPress={() => selectPickerValue(option)}><Text style={styles.modalOptionText}>{option}</Text></TouchableOpacity>))}
                {activePicker === 'height' && heightOptions.map(option => (<TouchableOpacity key={option} style={styles.modalOption} onPress={() => selectPickerValue(option)}><Text style={styles.modalOptionText}>{option}</Text></TouchableOpacity>))}
                {activePicker === 'diet' && dietOptions.map(option => (<TouchableOpacity key={option} style={styles.modalOption} onPress={() => selectPickerValue(option)}><Text style={styles.modalOptionText}>{option}</Text></TouchableOpacity>))}
                {activePicker === 'education_highestDegree' && educationOptions.map(option => (<TouchableOpacity key={option} style={styles.modalOption} onPress={() => { updateNestedFormData('education', 'highestDegree', option); setShowPicker(false); }}><Text style={styles.modalOptionText}>{option}</Text></TouchableOpacity>))}
                {['smoking', 'drinking'].includes(activePicker) && habitOptions.map(option => (<TouchableOpacity key={option} style={styles.modalOption} onPress={() => selectPickerValue(option)}><Text style={styles.modalOptionText}>{option}</Text></TouchableOpacity>))}
                {activePicker === 'maritalStatus' && maritalStatusOptions.map(option => (<TouchableOpacity key={option} style={styles.modalOption} onPress={() => selectPickerValue(option)}><Text style={styles.modalOptionText}>{option}</Text></TouchableOpacity>))}
              </ScrollView>
              <TouchableOpacity style={styles.modalClose} onPress={() => setShowPicker(false)}><Text style={styles.modalCloseText}>Cancel</Text></TouchableOpacity>
            </View>
          </View>
        </Modal>
      </LinearGradient>
    </ImageBackground>
  );
}

const styles = StyleSheet.create({
  backgroundImage: { flex: 1, width: '100%', height: '100%' },
  gradientOverlay: { flex: 1 },
  container: { flex: 1 },
  scrollContainer: { flexGrow: 1, paddingHorizontal: 24, paddingVertical: 40 },
  header: { alignItems: 'center', marginBottom: 30 },
  headerTitle: { fontSize: 32, fontWeight: 'bold', color: '#fff', marginBottom: 8 },
  headerSubtitle: { fontSize: 14, color: 'rgba(255,255,255,0.7)' },
  stepIndicatorContainer: { flexDirection: 'row', justifyContent: 'center', alignItems: 'center', marginBottom: 30, paddingHorizontal: 20 },
  stepWrapper: { flexDirection: 'row', alignItems: 'center', flex: 1 },
  stepCircle: { width: 36, height: 36, borderRadius: 18, backgroundColor: 'rgba(255,255,255,0.2)', justifyContent: 'center', alignItems: 'center', borderWidth: 2, borderColor: 'rgba(255,255,255,0.3)' },
  stepCircleActive: { backgroundColor: '#FF6B6B', borderColor: '#FF6B6B' },
  stepNumber: { color: '#fff', fontSize: 14, fontWeight: 'bold' },
  stepNumberActive: { color: '#fff' },
  stepLine: { flex: 1, height: 2, backgroundColor: 'rgba(255,255,255,0.2)', marginHorizontal: 5 },
  stepLineActive: { backgroundColor: '#4CAF50' },
  formContent: { backgroundColor: 'rgba(255,255,255,0.1)', borderRadius: 24, padding: 20 },
  stepContainer: { width: '100%' },
  stepTitle: { fontSize: 24, fontWeight: 'bold', color: '#fff', marginBottom: 8 },
  stepSubtitle: { fontSize: 14, color: 'rgba(255,255,255,0.6)', marginBottom: 24 },
  sectionTitle: { fontSize: 18, fontWeight: 'bold', color: '#fff', marginTop: 10, marginBottom: 15 },
  inputGroup: { marginBottom: 18 },
  inputLabel: { fontSize: 14, fontWeight: '600', color: 'rgba(255,255,255,0.8)', marginBottom: 8 },
  input: { backgroundColor: 'rgba(255,255,255,0.12)', borderRadius: 12, paddingHorizontal: 16, paddingVertical: 14, fontSize: 16, color: '#fff', borderWidth: 1, borderColor: 'rgba(255,255,255,0.2)' },
  inputWrapper: { flexDirection: 'row', alignItems: 'center', backgroundColor: 'rgba(255,255,255,0.12)', borderRadius: 12, borderWidth: 1, borderColor: 'rgba(255,255,255,0.2)', paddingHorizontal: 16 },
  inputError: { borderColor: '#FF4444', borderWidth: 2 },
  textArea: { height: 100, textAlignVertical: 'top' },
  pickerButton: { backgroundColor: 'rgba(255,255,255,0.12)', borderRadius: 12, paddingHorizontal: 16, paddingVertical: 14, borderWidth: 1, borderColor: 'rgba(255,255,255,0.2)' },
  pickerButtonText: { fontSize: 16, color: '#fff' },
  pickerButtonPlaceholder: { fontSize: 16, color: 'rgba(255,255,255,0.5)' },
  rowContainer: { flexDirection: 'row', justifyContent: 'space-between' },
  eyeIcon: { fontSize: 20, color: 'rgba(255,255,255,0.6)', padding: 8 },
  errorText: { color: '#FF4444', fontSize: 12, marginTop: 5, marginLeft: 5 },
  buttonContainer: { flexDirection: 'row', justifyContent: 'space-between', marginTop: 20, gap: 12 },
  backButton: { flex: 1, height: 50, borderRadius: 25, overflow: 'hidden' },
  backGradient: { flex: 1, justifyContent: 'center', alignItems: 'center', borderWidth: 1, borderColor: 'rgba(255,255,255,0.3)', borderRadius: 25 },
  backButtonText: { color: '#fff', fontSize: 16, fontWeight: '600' },
  nextButton: { flex: 1, height: 50, borderRadius: 25, overflow: 'hidden' },
  nextGradient: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  nextButtonText: { color: '#fff', fontSize: 16, fontWeight: 'bold' },
  registerButton: { flex: 1, height: 50, borderRadius: 25, overflow: 'hidden' },
  registerGradient: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  registerButtonText: { color: '#fff', fontSize: 16, fontWeight: 'bold' },
  loginContainer: { flexDirection: 'row', justifyContent: 'center', marginTop: 20 },
  loginText: { color: 'rgba(255,255,255,0.6)', fontSize: 14 },
  loginLink: { color: '#FF8E8E', fontSize: 14, fontWeight: 'bold' },
  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'center', alignItems: 'center' },
  modalContent: { backgroundColor: '#1a1a1a', borderRadius: 20, padding: 20, width: width * 0.9, maxHeight: height * 0.8 },
  modalTitle: { fontSize: 20, fontWeight: 'bold', color: '#fff', marginBottom: 20, textAlign: 'center' },
  modalScroll: { maxHeight: height * 0.6 },
  modalOption: { paddingVertical: 15, borderBottomWidth: 1, borderBottomColor: 'rgba(255,255,255,0.1)' },
  modalOptionText: { fontSize: 16, color: '#fff', textAlign: 'center' },
  modalClose: { marginTop: 15, paddingVertical: 12, backgroundColor: 'rgba(255,255,255,0.1)', borderRadius: 10 },
  modalCloseText: { fontSize: 16, color: '#FF6B6B', textAlign: 'center', fontWeight: '600' },
  datePickerRow: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 20 },
  datePickerColumn: { flex: 1, alignItems: 'center', marginHorizontal: 5 },
  dateLabel: { fontSize: 14, color: '#fff', marginBottom: 8 },
  dateInput: { backgroundColor: 'rgba(255,255,255,0.12)', borderRadius: 10, paddingHorizontal: 15, paddingVertical: 12, fontSize: 16, color: '#fff', width: '100%', textAlign: 'center' },
  datePickerButtons: { flexDirection: 'row', justifyContent: 'space-between', gap: 10 },
  dateCancelButton: { flex: 1, paddingVertical: 12, backgroundColor: 'rgba(255,255,255,0.1)', borderRadius: 10 },
  dateCancelText: { color: '#fff', textAlign: 'center', fontSize: 16 },
  dateSaveButton: { flex: 1, paddingVertical: 12, backgroundColor: '#FF6B6B', borderRadius: 10 },
  dateSaveText: { color: '#fff', textAlign: 'center', fontSize: 16, fontWeight: 'bold' },
  paymentCard: { backgroundColor: 'rgba(255,255,255,0.15)', borderRadius: 20, padding: 20, marginTop: 10 },
  paymentHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', marginBottom: 20, gap: 10 },
  paymentEmoji: { fontSize: 30 },
  paymentTitle: { fontSize: 20, fontWeight: 'bold', color: '#fff' },
  pricingContainer: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 15, marginBottom: 20 },
  originalPrice: { fontSize: 18, color: 'rgba(255,255,255,0.5)', textDecorationLine: 'line-through' },
  discountedPrice: { fontSize: 32, fontWeight: 'bold', color: '#FFD700' },
  saveText: { fontSize: 14, color: '#4CAF50', fontWeight: '600' },
  benefitsList: { marginBottom: 25 },
  benefitItem: { flexDirection: 'row', alignItems: 'center', marginBottom: 12, gap: 10 },
  benefitText: { fontSize: 14, color: 'rgba(255,255,255,0.9)' },
  payButton: { borderRadius: 25, overflow: 'hidden' },
  payGradient: { paddingVertical: 16, alignItems: 'center' },
  payButtonText: { fontSize: 18, fontWeight: 'bold', color: '#fff' },
  paymentSuccess: { alignItems: 'center', padding: 20 },
  paymentSuccessText: { fontSize: 18, fontWeight: 'bold', color: '#4CAF50', marginTop: 10 },
  paymentSuccessSubtext: { fontSize: 12, color: 'rgba(255,255,255,0.7)', marginTop: 5 },
  skipButton: { marginTop: 15, paddingVertical: 12, alignItems: 'center', borderRadius: 25, backgroundColor: 'rgba(255,255,255,0.1)' },
  skipButtonText: { color: 'rgba(255,255,255,0.6)', fontSize: 14, textDecorationLine: 'underline' },
});
