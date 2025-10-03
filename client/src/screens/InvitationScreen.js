import React, { useState } from 'react';
import { View, Text, StyleSheet, Button, Alert } from 'react-native';
import { useRoute } from '@react-navigation/native';
import { sendInvitations } from '../services/invitationService';

const InvitationScreen = () => {
    const route = useRoute();
    const { eventId, eventName } = route.params;
    const [isSending, setIsSending] = useState(false);

    const handleSend = async (method) => {
        try {
            setIsSending(true);
            const channels = method === 'both' ? ['email', 'sms'] : [method];
            const result = await sendInvitations(eventId, channels);
            Alert.alert('Invitations Sent', `Sent to ${result.count} guests.`);
        } catch (err) {
            Alert.alert('Error', err.message || 'Failed to send invitations.');
        } finally {
            setIsSending(false);
        }
    };

    return (
        <View style={styles.container}>
            <Text style={styles.title}>Send Invitations for {eventName}</Text>
            <View style={styles.buttonContainer}>
                 <Button title={isSending ? 'Sending...' : 'Send Email'} onPress={() => handleSend('email')} disabled={isSending} />
                 <Button title={isSending ? 'Sending...' : 'Send SMS'} onPress={() => handleSend('sms')} disabled={isSending} />
                 <Button title={isSending ? 'Sending...' : 'Email + SMS'} onPress={() => handleSend('both')} disabled={isSending} />
            </View>
        </View>
    );
};

const styles = StyleSheet.create({
    container: {
        flex: 1,
        padding: 20,
        justifyContent: 'center',
        alignItems: 'center',
    },
    title: {
        fontSize: 20,
        fontWeight: 'bold',
        marginBottom: 20,
        textAlign: 'center',
    },
    buttonContainer: {
        marginTop: 20,
         width: '80%',
         justifyContent: 'space-around',
         height: 150,
    }
});

export default InvitationScreen; 