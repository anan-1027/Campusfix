import { useEffect, useState } from 'react'
import { Mail, Send, Loader2 } from 'lucide-react'
import Modal from '../common/Modal'
import Button from '../common/Button'
import Input from '../common/Input'
import Select from '../common/Select'
import Textarea from '../common/Textarea'
import { useToast } from '../../hooks/useToast'
import { complaintService } from '../../services/complaintService'

/**
 * Auto-generated email for a complaint: recipient defaults to the floor
 * in-charge, subject/body are built by the backend and can be edited
 * (custom message) before sending via SES (cloud) or the user's mail client.
 */
export default function EmailModal({ open, onClose, complaintId, complaintTitle }) {
  const toast = useToast()
  const [loading, setLoading] = useState(false)
  const [sending, setSending] = useState(false)
  const [recipients, setRecipients] = useState([])
  const [to, setTo] = useState('')
  const [customTo, setCustomTo] = useState('')
  const [subject, setSubject] = useState('')
  const [body, setBody] = useState('')

  useEffect(() => {
    if (!open || !complaintId) return
    setLoading(true)
    setTo('')
    setCustomTo('')
    setSubject('')
    setBody('')
    complaintService
      .emailDraft(complaintId)
      .then((draft) => {
        setRecipients(draft.recipients || [])
        setTo(draft.to)
        setSubject(draft.subject)
        setBody(draft.body)
      })
      .catch((err) => toast.error(err.message))
      .finally(() => setLoading(false))
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, complaintId])

  const send = async () => {
    const target = customTo.trim() || to
    if (!target || !subject.trim() || !body.trim()) {
      toast.error('Recipient, subject and message are required.')
      return
    }
    setSending(true)
    try {
      const result = await complaintService.emailSend(complaintId, {
        to: target,
        subject: subject.trim(),
        body: body.trim(),
      })
      if (result.mode === 'ses') {
        toast.success(`Email sent to ${target} via SES`)
        onClose?.()
      } else {
        toast.info('Opening your email app with the message pre-filled')
        window.location.href = result.mailto
      }
    } catch (err) {
      toast.error(err.message)
    } finally {
      setSending(false)
    }
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Email the facility in-charge"
      subtitle={complaintTitle || 'Auto-generated email — edit anything before sending'}
      size="lg"
      footer={
        <>
          <Button variant="secondary" onClick={onClose} disabled={sending}>
            Cancel
          </Button>
          <Button icon={Send} onClick={send} loading={sending}>
            Send email
          </Button>
        </>
      }
    >
      {loading ? (
        <div className="flex items-center justify-center gap-2 py-10 text-sm text-slate-500">
          <Loader2 size={16} className="animate-spin" /> Generating email…
        </div>
      ) : (
        <div className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <Select
              label="Send to"
              value={to}
              onChange={(e) => setTo(e.target.value)}
              options={recipients.map((r) => ({ value: r.email, label: `${r.label} — ${r.name}` }))}
            />
            <Input
              label="Custom recipient (optional)"
              type="email"
              placeholder="someone@college.edu"
              value={customTo}
              onChange={(e) => setCustomTo(e.target.value)}
              hint="Overrides the selection above when filled."
            />
          </div>
          <Input
            label="Subject"
            value={subject}
            onChange={(e) => setSubject(e.target.value)}
          />
          <Textarea
            label="Message (customise as needed)"
            rows={10}
            value={body}
            onChange={(e) => setBody(e.target.value)}
          />
          <p className="flex items-start gap-2 rounded-lg bg-slate-50 px-3 py-2 text-[11px] leading-4 text-slate-500">
            <Mail size={13} className="mt-0.5 shrink-0" />
            Auto-generated from the complaint details. Without cloud SES configured, sending opens your
            default mail app with everything pre-filled.
          </p>
        </div>
      )}
    </Modal>
  )
}
