import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, Button, Alert, TextInput, Modal, ScrollView } from 'react-native';
import { useRoute } from '@react-navigation/native';
import { sendInvitations, resendByStatus } from '../services/invitationService';
import * as guestService from '../services/guestService';
import * as eventService from '../services/eventService';

const templates = [
  { id: 'simple', subject: 'You are invited!', body: 'Please join us for our event.' },
  { id: 'formal', subject: 'Invitation', body: 'We cordially invite you to our event.' },
  { id: 'casual', subject: 'Party time!', body: 'Come hang out with us at our event.' },
];

const InvitationScreen = () => {
    const route = useRoute();
    const { eventId, eventName } = route.params;
    const [isSending, setIsSending] = useState(false);
    const [channels, setChannels] = useState(['email']);
    const [selectedTemplate, setSelectedTemplate] = useState(templates[0]);
    const [subject, setSubject] = useState(selectedTemplate.subject);
    const [body, setBody] = useState(selectedTemplate.body);
    const [previewOpen, setPreviewOpen] = useState(false);
    const [guests, setGuests] = useState([]);
    const [sampleGuestId, setSampleGuestId] = useState(null);
    const [event, setEvent] = useState(null);

    useEffect(() => {
      (async () => {
        try {
          const data = await guestService.getGuests(eventId);
          setGuests(data.guests || []);
          if ((data.guests || []).length > 0) setSampleGuestId((data.guests || [])[0]._id);
        } catch {}
        try {
          const ev = await eventService.getEventById(eventId);
          setEvent(ev.event);
        } catch {}
      })();
    }, [eventId]);

    const handleTemplate = (tpl) => {
        setSelectedTemplate(tpl);
        setSubject(tpl.subject);
        setBody(tpl.body);
    };

    const toggleChannel = (ch) => {
      setChannels((prev) => (prev.includes(ch) ? prev.filter((c) => c !== ch) : [...prev, ch]));
    };

    const handleSend = async () => {
        try {
            setIsSending(true);
            const result = await sendInvitations(eventId, { channels, subject, body });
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

            <Text style={styles.sectionTitle}>Template</Text>
            <View style={styles.templateRow}>
              {templates.map((tpl) => (
                <Button key={tpl.id} title={tpl.id} onPress={() => handleTemplate(tpl)} accessibilityLabel={`Select template ${tpl.id}`} />
              ))}
            </View>

            <Text style={styles.label}>Subject</Text>
            <TextInput testID="subjectInput" style={styles.input} value={subject} onChangeText={setSubject} />
            <Text style={styles.label}>Body</Text>
            <TextInput testID="bodyInput" style={[styles.input, styles.textArea]} value={body} onChangeText={setBody} multiline numberOfLines={4} />

            <Text style={styles.sectionTitle}>Channels</Text>
            <View style={styles.templateRow}>
              <Button title={channels.includes('email') ? 'Email ✓' : 'Email'} onPress={() => toggleChannel('email')} accessibilityLabel="Toggle Email channel" />
              <Button title={channels.includes('sms') ? 'SMS ✓' : 'SMS'} onPress={() => toggleChannel('sms')} accessibilityLabel="Toggle SMS channel" />
            </View>

            <Text style={styles.sectionTitle}>Preview with guest</Text>
            <ScrollView horizontal style={{ marginBottom: 8 }}>
              {guests.map(g => (
                <View key={g._id} style={{ marginRight: 8 }}>
                  <Button title={(sampleGuestId===g._id? '✓ ': '') + (g.name || g.email || g.phone)} onPress={() => setSampleGuestId(g._id)} />
                </View>
              ))}
            </ScrollView>

            <Text style={styles.sectionTitle}>Resend by RSVP Status</Text>
            <View style={styles.templateRow}>
              <Button title="Invited" onPress={async () => { const r = await resendByStatus(eventId, 'Invited', channels); Alert.alert('Resent', `${r.count} invitations resent.`); }} />
              <Button title="Maybe" onPress={async () => { const r = await resendByStatus(eventId, 'Maybe', channels); Alert.alert('Resent', `${r.count} invitations resent.`); }} />
              <Button title="Declined" onPress={async () => { const r = await resendByStatus(eventId, 'Declined', channels); Alert.alert('Resent', `${r.count} invitations resent.`); }} />
            </View>

            <View style={{ height: 8 }} />
            <Button testID="previewButton" title="Preview" onPress={() => setPreviewOpen(true)} />
            <View style={{ height: 8 }} />
            <Button title={isSending ? 'Sending...' : 'Send Invitations'} onPress={handleSend} disabled={isSending} />

            <Modal visible={previewOpen} transparent={true} onRequestClose={() => setPreviewOpen(false)}>
              <View style={{ flex:1, backgroundColor:'rgba(0,0,0,0.4)', justifyContent:'center', alignItems:'center' }}>
                <View style={{ backgroundColor:'#fff', padding:16, borderRadius:8, width:'90%' }}>
                  <Text style={{ fontWeight:'700', marginBottom:8 }}>Preview</Text>
                  {(() => {
                    const g = guests.find(x => x._id===sampleGuestId) || {};
                    const ev = event || { name: eventName };
                    const when = ev?.dateTime ? new Date(ev.dateTime).toLocaleString() : '';
                    const where = ev?.location?.address || '';
                    const host = Array.isArray(ev?.hostNames) ? ev.hostNames.join(', ') : '';
                    const replacer = (s) => s
                      .replace(/\[Guest Name\]/g, g.name || 'Guest')
                      .replace(/\[Event Name\]/g, ev.name || '')
                      .replace(/\[Event DateTime\]/g, when)
                      .replace(/\[Event Location\]/g, where)
                      .replace(/\[Host Names\]/g, host);
                    return (
                      <>
                        <Text style={{ fontWeight:'600' }}>Subject:</Text>
                        <Text style={{ marginBottom:8 }}>{replacer(subject)}</Text>
                        <Text style={{ fontWeight:'600' }}>Body (Plain):</Text>
                        <Text style={{ marginBottom:12 }}>{replacer(body)}</Text>
                        <Text style={{ fontWeight:'600' }}>Body (HTML Styled):</Text>
                        <View style={{ padding:10, borderWidth:1, borderColor:'#ddd', borderRadius:6, backgroundColor:'#fafafa' }}>
                          <Text style={{ fontSize:18, fontWeight:'700', marginBottom:6 }}>{replacer(subject)}</Text>
                          <Text>{replacer(body)}</Text>
                        </View>
                      </>
                    );
                  })()}
                  <Button title="Close" onPress={() => setPreviewOpen(false)} />
                </View>
              </View>
            </Modal>
        </View>
    );
};

const styles = StyleSheet.create({
    container: { flex: 1, padding: 20 },
    title: { fontSize: 20, fontWeight: 'bold', marginBottom: 12, textAlign: 'center' },
    sectionTitle: { fontSize: 16, fontWeight: '600', marginTop: 12, marginBottom: 6 },
    templateRow: { flexDirection: 'row', justifyContent: 'space-around', marginBottom: 6 },
    label: { marginTop: 10, marginBottom: 6 },
    input: { borderWidth: 1, borderColor: '#ccc', borderRadius: 6, paddingHorizontal: 10, height: 40 },
    textArea: { height: 100, textAlignVertical: 'top' },
});

export default InvitationScreen; 