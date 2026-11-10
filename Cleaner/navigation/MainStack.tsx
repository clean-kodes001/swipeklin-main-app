// Cleaner/navigation/MainStack.tsx
import React from 'react';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { MainStackParamList } from './types';

// Onboarding steps (screens folder)
import Step1 from '../screens/Profile/Step1';
import Step2 from '../screens/Profile/Step2';
import Step3 from '../screens/Profile/Step3';
import Step4 from '../screens/Profile/Step4';
import Step5 from '../screens/Profile/Step5';
import PendingReview from '../components/Onboarding/PendingReview';
import SuccessMessage from '../components/Onboarding/SuccessMessage';

// Dashboard
import MainTabs from './MainTabs';

// Dashboard pushes
import ProfileScreen from '../screens/Profile/ProfileScreen';
import ProfileInfo from '../screens/Profile/ProfileInfo';
import EditProfileInfomation from '../screens/Profile/EditProfileInfomation';
import EditProfileOtp from '../screens/Profile/EditProfileOtp';
import UpdateDocuments from '../screens/Profile/UpdateDocuments';
import ContactSupport from '../screens/Profile/ContactSupport';
import ContactUs from '../screens/Profile/ContactUs';
import InviteFriends from '../screens/Profile/InviteFriends';
import AccountInfomation from '../screens/Dashboard/AccountInfomation';
import HistoryDetails from '../screens/History/HistoryDetails';
import Amend from '../screens/Dashboard/Amend';
import Rate from '../screens/Dashboard/Rate';
import Logs from '../screens/Dashboard/Logs';
import ViewImages from '../screens/Extra/ViewImages';
import ChatRoom from '../screens/Dashboard/Chat/ChatRoom';

const Stack = createNativeStackNavigator<MainStackParamList>();

interface Props {
  initialRouteName?: keyof MainStackParamList;
}

export const MainStack: React.FC<Props> = ({ initialRouteName }) => {
  return (
    <Stack.Navigator
      initialRouteName={initialRouteName ?? 'Tabs'}
      screenOptions={{
        headerShown: false,
        animation: 'slide_from_right',
      }}
    >
      {/* Onboarding */}
      <Stack.Screen name="step1" component={Step1} />
      <Stack.Screen name="step2" component={Step2} />
      <Stack.Screen name="step3" component={Step3} />
      <Stack.Screen name="step4" component={Step4} />
      <Stack.Screen name="step5" component={Step5} />
      <Stack.Screen name="successInfo" component={SuccessMessage} />
      <Stack.Screen name="pendingReview" component={PendingReview} />

      {/* Dashboard root */}
      <Stack.Screen name="Tabs" component={MainTabs} />

      {/* Dashboard pushes */}
      <Stack.Screen name="profile" component={ProfileScreen} />
      <Stack.Screen name="profileinfo" component={ProfileInfo} />
      <Stack.Screen name="editprofileinfo" component={EditProfileInfomation} />
      <Stack.Screen name="editprofileotp" component={EditProfileOtp} />
      <Stack.Screen name="documentupload" component={UpdateDocuments} />
      <Stack.Screen name="contactsupport" component={ContactSupport} />
      <Stack.Screen name="contactus" component={ContactUs} />
      <Stack.Screen name="invitefriends" component={InviteFriends} />
      <Stack.Screen name="myaccount" component={AccountInfomation} />
      <Stack.Screen name="historydetails" component={HistoryDetails} />
      <Stack.Screen name="amend" component={Amend} />
      <Stack.Screen name="rate" component={Rate} />
      <Stack.Screen name="logs" component={Logs} />
      <Stack.Screen name="viewimages" component={ViewImages} />
      <Stack.Screen name="chatroom" component={ChatRoom} />
    </Stack.Navigator>
  );
};

export default MainStack;