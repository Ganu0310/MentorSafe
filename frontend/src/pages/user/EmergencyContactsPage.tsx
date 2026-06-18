import React, { useState, useEffect } from 'react';
import { m, AnimatePresence } from 'framer-motion';
import { UserPlus, Phone, Mail, Trash2, Edit2, GripVertical, Users, Loader2 } from 'lucide-react';
import { Card, CardTitle } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Badge } from '@/components/ui/Badge';
import { Modal } from '@/components/ui/Modal';
import { useToast } from '@/components/ui/Toast';
import type { EmergencyContact, CreateContactPayload } from '@/types';
import { contactsService } from '@/services/contacts.service';

const EmergencyContactsPage: React.FC = () => {
  const { addToast } = useToast();
  const [contacts, setContacts] = useState<EmergencyContact[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [showAddModal, setShowAddModal] = useState(false);
  const [editingContact, setEditingContact] = useState<EmergencyContact | null>(null);

  const [form, setForm] = useState({ name: '', relation: '', phone: '', email: '' });

  useEffect(() => {
    const fetchContacts = async () => {
      try {
        setIsLoading(true);
        const data = await contactsService.getContacts();
        setContacts(data);
      } catch (err: any) {
        addToast({
          type: 'error',
          title: 'Failed to load contacts',
          description: err.response?.data?.message || err.message || 'Something went wrong.'
        });
      } finally {
        setIsLoading(false);
      }
    };
    fetchContacts();
  }, [addToast]);

  const handleSave = async () => {
    if (!form.name || !form.relation || !form.phone) {
      addToast({ type: 'warning', title: 'Missing fields', description: 'Name, relation, and phone are required.' });
      return;
    }

    let cleanPhone = form.phone.replace(/\s+/g, '');
    if (!cleanPhone.startsWith('+')) {
      if (/^\d{10}$/.test(cleanPhone)) {
        cleanPhone = `+91${cleanPhone}`;
      } else {
        addToast({ type: 'warning', title: 'Invalid phone number', description: 'Please include country code starting with + (e.g., +919876543210).' });
        return;
      }
    }
    if (!/^\+[1-9]\d{7,14}$/.test(cleanPhone)) {
      addToast({ type: 'warning', title: 'Invalid phone number', description: 'Phone number must start with a + and include country code (e.g., +919876543210).' });
      return;
    }

    const payload: CreateContactPayload = {
      name: form.name,
      relation: form.relation,
      phone: cleanPhone,
      email: form.email || undefined,
      notificationChannels: form.email ? ['SMS', 'EMAIL'] : ['SMS'],
      priority: editingContact ? editingContact.priority : contacts.length + 1,
    };

    try {
      setIsSaving(true);
      if (editingContact) {
        const updated = await contactsService.updateContact(editingContact._id, payload);
        setContacts((prev) => prev.map((c) => (c._id === editingContact._id ? updated : c)));
        addToast({ type: 'success', title: 'Contact updated' });
      } else {
        const added = await contactsService.addContact(payload);
        setContacts((prev) => [...prev, added]);
        addToast({ type: 'success', title: 'Contact added' });
      }
      resetForm();
    } catch (err: any) {
      addToast({
        type: 'error',
        title: editingContact ? 'Failed to update contact' : 'Failed to add contact',
        description: err.response?.data?.message || err.message || 'Something went wrong.'
      });
    } finally {
      setIsSaving(false);
    }
  };

  const handleDelete = async (id: string) => {
    try {
      await contactsService.deleteContact(id);
      setContacts((prev) => prev.filter((c) => c._id !== id));
      addToast({ type: 'info', title: 'Contact removed' });
    } catch (err: any) {
      addToast({
        type: 'error',
        title: 'Failed to delete contact',
        description: err.response?.data?.message || err.message || 'Something went wrong.'
      });
    }
  };

  const resetForm = () => {
    setForm({ name: '', relation: '', phone: '', email: '' });
    setShowAddModal(false);
    setEditingContact(null);
  };

  const openEdit = (contact: EmergencyContact) => {
    setEditingContact(contact);
    setForm({ name: contact.name, relation: contact.relation, phone: contact.phone, email: contact.email || '' });
    setShowAddModal(true);
  };

  return (
    <div className="max-w-3xl space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-charcoal-900">Emergency Contacts</h1>
          <p className="text-charcoal-500 mt-1">People who will be notified when you trigger SOS</p>
        </div>
        <Button onClick={() => setShowAddModal(true)} leftIcon={<UserPlus className="w-4 h-4" />}>
          Add Contact
        </Button>
      </div>

      {isLoading ? (
        <Card>
          <div className="card-padding flex flex-col items-center justify-center py-16 text-center">
            <Loader2 className="w-8 h-8 text-navy-600 animate-spin mb-3" />
            <p className="text-sm text-charcoal-500">Loading emergency contacts...</p>
          </div>
        </Card>
      ) : contacts.length === 0 ? (
        <Card>
          <div className="card-padding flex flex-col items-center justify-center py-12 text-center">
            <div className="w-14 h-14 bg-surface-100 rounded-xl flex items-center justify-center mb-4">
              <Users className="w-7 h-7 text-charcoal-300" />
            </div>
            <h3 className="text-lg font-semibold text-charcoal-700 mb-1">No contacts yet</h3>
            <p className="text-sm text-charcoal-400 max-w-sm mb-6">
              Add trusted contacts who will be notified via SMS or email when you trigger an emergency alert.
            </p>
            <Button onClick={() => setShowAddModal(true)} leftIcon={<UserPlus className="w-4 h-4" />}>
              Add First Contact
            </Button>
          </div>
        </Card>
      ) : (
        <div className="space-y-3">
          <AnimatePresence>
            {contacts.map((contact, index) => (
              <m.div
                key={contact._id}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, x: -100 }}
                transition={{ duration: 0.2 }}
              >
                <Card>
                  <div className="card-padding flex items-center gap-4">
                    <div className="hidden sm:flex text-charcoal-300">
                      <GripVertical className="w-5 h-5" />
                    </div>
                    <div className="w-10 h-10 bg-navy-100 rounded-full flex items-center justify-center flex-shrink-0">
                      <span className="text-sm font-semibold text-navy-700">
                         {contact.name.charAt(0).toUpperCase()}
                      </span>
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2">
                        <p className="font-medium text-charcoal-900 truncate">{contact.name}</p>
                        <Badge variant="gray">{contact.relation}</Badge>
                        <Badge variant="navy">#{index + 1}</Badge>
                      </div>
                      <div className="flex items-center gap-3 mt-1 text-sm text-charcoal-500">
                        <span className="flex items-center gap-1"><Phone className="w-3 h-3" /> {contact.phone}</span>
                        {contact.email && <span className="flex items-center gap-1"><Mail className="w-3 h-3" /> {contact.email}</span>}
                      </div>
                    </div>
                    <div className="flex items-center gap-1">
                      <button type="button" onClick={() => openEdit(contact)} className="p-2 rounded-lg text-charcoal-400 hover:text-charcoal-600 hover:bg-surface-100 transition-colors" aria-label={`Edit ${contact.name}`}>
                        <Edit2 className="w-4 h-4" />
                      </button>
                      <button type="button" onClick={() => handleDelete(contact._id)} className="p-2 rounded-lg text-charcoal-400 hover:text-emergency-600 hover:bg-emergency-50 transition-colors" aria-label={`Delete ${contact.name}`}>
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                </Card>
              </m.div>
            ))}
          </AnimatePresence>
        </div>
      )}

      {/* Add/Edit Modal */}
      <Modal
        isOpen={showAddModal}
        onClose={resetForm}
        title={editingContact ? 'Edit Contact' : 'Add Emergency Contact'}
        description="This person will be notified when you trigger an SOS alert."
      >
        <div className="space-y-4">
          <Input label="Name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="Contact's full name" required disabled={isSaving} />
          <Input label="Relation" value={form.relation} onChange={(e) => setForm({ ...form, relation: e.target.value })} placeholder="e.g. Mother, Friend, Mentor" required disabled={isSaving} />
          <Input label="Phone" type="tel" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} placeholder="+91 XXXXX XXXXX" required disabled={isSaving} />
          <Input label="Email" type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} placeholder="Optional" disabled={isSaving} />
          <div className="flex gap-3 pt-2">
            <Button variant="secondary" fullWidth onClick={resetForm} disabled={isSaving}>Cancel</Button>
            <Button fullWidth onClick={handleSave} isLoading={isSaving}>
              {editingContact ? 'Update' : 'Add Contact'}
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
};

export default EmergencyContactsPage;
