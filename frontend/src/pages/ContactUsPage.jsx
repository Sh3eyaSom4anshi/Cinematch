import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { Mail, Copy, Check, Send, Sparkles, User, MessageSquare, Info, MapPin, GraduationCap, AlertCircle, CheckCircle2 } from 'lucide-react';
import { useToast } from '../context/ToastContext';
import { contactApi } from '../api/contact';

export const ContactUsPage = () => {
  const { showToast } = useToast();
  const [copiedEmail, setCopiedEmail] = useState(null);

  // Contact form state
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    subject: '',
    message: '',
  });
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitStatus, setSubmitStatus] = useState(null); // { type: 'success' | 'error', text: string }

  // 4 Team Members as requested
  const teamMembers = [
    {
      name: 'Shreya Somwanshi',
      email: 'shreyasomwanshi2507@gmail.com',
      initials: 'SS',
      role: 'Project Developer',
      gradient: 'linear-gradient(135deg, #e50914, #ff5252)',
    },
    {
      name: 'Vaishnavi Mundhe',
      email: 'vaishnavimundhe48@gmail.com',
      initials: 'VM',
      role: 'Project Developer',
      gradient: 'linear-gradient(135deg, #f5c518, #ff9800)',
    },
    {
      name: 'Diksha Dhanve',
      email: 'dikshadhanve4@gmail.com',
      initials: 'DD',
      role: 'Project Developer',
      gradient: 'linear-gradient(135deg, #00d2d3, #0984e3)',
    },
    {
      name: 'Shreyal Khasare',
      email: 'Shreyalkhasre@gmail.com',
      initials: 'SK',
      role: 'Project Developer',
      gradient: 'linear-gradient(135deg, #a855f7, #6c5ce7)',
    },
  ];

  const handleCopyEmail = (email, name) => {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(email)
        .then(() => {
          setCopiedEmail(email);
          showToast(`Copied ${name}'s email to clipboard!`, 'success');
          setTimeout(() => setCopiedEmail(null), 2500);
        })
        .catch(() => {
          showToast(`Failed to copy email automatically. Address: ${email}`, 'error');
        });
    } else {
      // Fallback for older browsers
      const textarea = document.createElement('textarea');
      textarea.value = email;
      document.body.appendChild(textarea);
      textarea.select();
      document.execCommand('copy');
      document.body.removeChild(textarea);
      setCopiedEmail(email);
      showToast(`Copied ${name}'s email to clipboard!`, 'success');
      setTimeout(() => setCopiedEmail(null), 2500);
    }
  };

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
    if (submitStatus) setSubmitStatus(null);
  };

  const handleFormSubmit = async (e) => {
    e.preventDefault();
    if (isSubmitting) return;

    const name = formData.name.trim();
    const email = formData.email.trim();
    const subject = formData.subject.trim();
    const message = formData.message.trim();

    if (!name || !email || !subject || !message) {
      const msg = 'Please fill out all required fields.';
      setSubmitStatus({ type: 'error', text: msg });
      showToast(msg, 'error');
      return;
    }

    if (name.length < 2) {
      const msg = 'Please enter your full name (at least 2 characters).';
      setSubmitStatus({ type: 'error', text: msg });
      showToast(msg, 'error');
      return;
    }

    const emailRegex = /^[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}$/;
    if (!emailRegex.test(email)) {
      const msg = 'Please enter a valid email address.';
      setSubmitStatus({ type: 'error', text: msg });
      showToast(msg, 'error');
      return;
    }

    if (subject.length < 3) {
      const msg = 'Subject must be at least 3 characters long.';
      setSubmitStatus({ type: 'error', text: msg });
      showToast(msg, 'error');
      return;
    }

    if (message.length < 10) {
      const msg = 'Message must be at least 10 characters long.';
      setSubmitStatus({ type: 'error', text: msg });
      showToast(msg, 'error');
      return;
    }

    setIsSubmitting(true);
    setSubmitStatus(null);

    try {
      const res = await contactApi.sendMessage({ name, email, subject, message });
      const successMsg =
        res?.message ||
        'Your message has been delivered to all four CineMatch developers!';
      setSubmitStatus({ type: 'success', text: successMsg });
      showToast(successMsg, 'success');
      setFormData({ name: '', email: '', subject: '', message: '' });
    } catch (err) {
      const errMsg =
        err?.response?.data?.error ||
        err?.message ||
        'Failed to deliver your message. Please try again or email our team directly.';
      setSubmitStatus({ type: 'error', text: errMsg });
      showToast(errMsg, 'error');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="container" style={styles.page}>
      {/* Header Section */}
      <motion.div
        initial={{ opacity: 0, y: 15 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4 }}
        style={styles.header}
      >
        <div style={styles.badge}>
          <Sparkles size={14} color="var(--accent-crimson)" />
          <span>CONNECT WITH OUR TEAM</span>
        </div>
        <h1 style={styles.title}>Get in Touch</h1>
        <p style={styles.subtitle}>
          Have questions, suggestions or feedback about CineMatch? We'd love to hear from you.
        </p>
      </motion.div>

      {/* Main Grid: Team Contact Cards + Contact Form */}
      <div style={styles.mainGrid}>
        {/* Left Column: Team Contact Cards */}
        <div style={styles.teamSection}>
          <div style={styles.sectionHeader}>
            <h2 style={styles.sectionTitle}>Project Engineering Team</h2>
            <p style={styles.sectionDesc}>
              Reach out directly to any of the developers behind CineMatch.
            </p>
          </div>

          <div style={styles.teamCardsList}>
            {teamMembers.map((member, index) => {
              const isCopied = copiedEmail === member.email;
              return (
                <motion.div
                  key={member.email}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.35, delay: index * 0.08 }}
                  whileHover={{ y: -3, borderColor: 'rgba(255, 255, 255, 0.22)' }}
                  style={styles.card}
                >
                  <div style={styles.cardLeft}>
                    <div style={{ ...styles.avatar, background: member.gradient }}>
                      {member.initials}
                    </div>
                    <div style={styles.memberInfo}>
                      <h3 style={styles.memberName}>{member.name}</h3>
                      <span style={styles.memberRole}>{member.role}</span>
                      <a
                        href={`mailto:${member.email}`}
                        style={styles.emailLink}
                        title={`Send an email to ${member.name}`}
                      >
                        <Mail size={14} color="var(--accent-crimson)" />
                        <span style={styles.emailText}>{member.email}</span>
                      </a>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => handleCopyEmail(member.email, member.name)}
                    style={{
                      ...styles.copyBtn,
                      backgroundColor: isCopied ? 'rgba(46, 213, 115, 0.15)' : 'rgba(255, 255, 255, 0.06)',
                      color: isCopied ? '#2ed573' : 'var(--text-secondary)',
                      borderColor: isCopied ? 'rgba(46, 213, 115, 0.4)' : 'var(--border-subtle)',
                    }}
                    title="Copy email address"
                  >
                    {isCopied ? (
                      <>
                        <Check size={14} color="#2ed573" />
                        <span>Copied</span>
                      </>
                    ) : (
                      <>
                        <Copy size={14} />
                        <span>Copy Email</span>
                      </>
                    )}
                  </button>
                </motion.div>
              );
            })}
          </div>

          {/* Institutional Info Card */}
          <div style={styles.institutionCard}>
            <div style={styles.institutionHeader}>
              <GraduationCap size={18} color="var(--accent-gold)" />
              <span style={styles.institutionTitle}>Academic Affiliation</span>
            </div>
            <p style={styles.institutionText}>
              Department of Computer Science and Engineering (AI & ML)
              <br />
              <strong>Vishwakarma Institute of Technology, Pune (VIT Pune)</strong>
            </p>
            <div style={styles.locationRow}>
              <MapPin size={13} color="var(--text-muted)" />
              <span>Bibwewadi, Pune, Maharashtra 411037</span>
            </div>
          </div>
        </div>

        {/* Right Column: Contact Form */}
        <motion.div
          initial={{ opacity: 0, x: 20 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.45 }}
          style={styles.formContainer}
        >
          <div style={styles.formHeader}>
            <div style={styles.formIcon}>
              <MessageSquare size={20} color="var(--accent-crimson)" />
            </div>
            <div>
              <h2 style={styles.formTitle}>Send a Message</h2>
              <p style={styles.formDesc}>
                Fill in your feedback, inquiries or algorithmic queries below.
              </p>
            </div>
          </div>

          {submitStatus && (
            <div
              role="status"
              style={{
                display: 'flex',
                alignItems: 'flex-start',
                gap: '0.65rem',
                padding: '0.85rem 1rem',
                borderRadius: '8px',
                marginBottom: '1rem',
                fontSize: '0.85rem',
                lineHeight: 1.45,
                backgroundColor:
                  submitStatus.type === 'success'
                    ? 'rgba(46, 213, 115, 0.1)'
                    : 'rgba(229, 9, 20, 0.1)',
                border:
                  submitStatus.type === 'success'
                    ? '1px solid rgba(46, 213, 115, 0.35)'
                    : '1px solid rgba(229, 9, 20, 0.35)',
                color: submitStatus.type === 'success' ? '#2ed573' : '#ff6b7a',
              }}
            >
              {submitStatus.type === 'success' ? (
                <CheckCircle2 size={18} style={{ flexShrink: 0, marginTop: 1 }} />
              ) : (
                <AlertCircle size={18} style={{ flexShrink: 0, marginTop: 1 }} />
              )}
              <span>{submitStatus.text}</span>
            </div>
          )}

          <form onSubmit={handleFormSubmit} style={styles.form} noValidate>
            <div style={styles.inputGroup}>
              <label htmlFor="name" style={styles.label}>
                Full Name <span style={styles.requiredStar}>*</span>
              </label>
              <div style={styles.inputWrapper}>
                <User size={16} color="var(--text-muted)" style={styles.inputIcon} />
                <input
                  id="name"
                  type="text"
                  name="name"
                  required
                  placeholder="e.g. John Doe"
                  value={formData.name}
                  onChange={handleInputChange}
                  style={styles.input}
                />
              </div>
            </div>

            <div style={styles.inputGroup}>
              <label htmlFor="email" style={styles.label}>
                Email Address <span style={styles.requiredStar}>*</span>
              </label>
              <div style={styles.inputWrapper}>
                <Mail size={16} color="var(--text-muted)" style={styles.inputIcon} />
                <input
                  id="email"
                  type="email"
                  name="email"
                  required
                  placeholder="e.g. john@example.com"
                  value={formData.email}
                  onChange={handleInputChange}
                  style={styles.input}
                />
              </div>
            </div>

            <div style={styles.inputGroup}>
              <label htmlFor="subject" style={styles.label}>
                Subject <span style={styles.requiredStar}>*</span>
              </label>
              <input
                id="subject"
                type="text"
                name="subject"
                required
                placeholder="e.g. Recommendation Algorithm Feedback / Dataset Question"
                value={formData.subject}
                onChange={handleInputChange}
                style={{ ...styles.input, paddingLeft: '1rem' }}
              />
            </div>

            <div style={styles.inputGroup}>
              <label htmlFor="message" style={styles.label}>
                Message <span style={styles.requiredStar}>*</span>
              </label>
              <textarea
                id="message"
                name="message"
                required
                rows={5}
                placeholder="Write your message, bug report, or feature request here..."
                value={formData.message}
                onChange={handleInputChange}
                style={styles.textarea}
              />
            </div>

            <button
              type="submit"
              disabled={isSubmitting}
              className="btn btn-primary"
              style={{ ...styles.submitBtn, opacity: isSubmitting ? 0.7 : 1 }}
            >
              <Send size={16} />
              <span>{isSubmitting ? 'Sending Message...' : 'Send Message'}</span>
            </button>
          </form>

          {/* Transparent Notice on Form Behavior */}
          <div style={styles.noticeBox}>
            <Info size={15} color="var(--accent-cyan)" style={{ flexShrink: 0, marginTop: 2 }} />
            <p style={styles.noticeText}>
              Messages submitted here are delivered directly via our backend mail service to all four
              CineMatch engineers, with your email address set as the Reply-To header.
            </p>
          </div>
        </motion.div>
      </div>
    </div>
  );
};

const styles = {
  page: {
    paddingTop: '2.5rem',
    paddingBottom: '5rem',
  },
  header: {
    textAlign: 'center',
    maxWidth: '720px',
    margin: '0 auto 3rem auto',
  },
  badge: {
    display: 'inline-flex',
    alignItems: 'center',
    gap: '0.45rem',
    fontSize: '0.75rem',
    fontWeight: 700,
    color: 'var(--accent-crimson)',
    backgroundColor: 'rgba(229, 9, 20, 0.1)',
    border: '1px solid rgba(229, 9, 20, 0.25)',
    padding: '0.35rem 0.85rem',
    borderRadius: '20px',
    marginBottom: '0.85rem',
    letterSpacing: '0.05em',
  },
  title: {
    fontSize: '2.5rem',
    fontWeight: 800,
    color: '#fff',
    letterSpacing: '-0.03em',
    marginBottom: '0.75rem',
  },
  subtitle: {
    fontSize: '1.05rem',
    color: 'var(--text-secondary)',
    lineHeight: 1.6,
  },
  mainGrid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fit, minmax(360px, 1fr))',
    gap: '2.5rem',
    alignItems: 'start',
  },
  teamSection: {
    display: 'flex',
    flexDirection: 'column',
    gap: '1.25rem',
  },
  sectionHeader: {
    marginBottom: '0.5rem',
  },
  sectionTitle: {
    fontSize: '1.4rem',
    fontWeight: 700,
    color: '#fff',
    marginBottom: '0.35rem',
  },
  sectionDesc: {
    fontSize: '0.9rem',
    color: 'var(--text-muted)',
    lineHeight: 1.5,
  },
  teamCardsList: {
    display: 'flex',
    flexDirection: 'column',
    gap: '1rem',
  },
  card: {
    backgroundColor: '#12141c',
    border: '1px solid var(--border-subtle)',
    borderRadius: '14px',
    padding: '1.25rem 1.4rem',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: '1rem',
    transition: 'all 0.2s ease',
  },
  cardLeft: {
    display: 'flex',
    alignItems: 'center',
    gap: '1rem',
    minWidth: 0,
  },
  avatar: {
    width: '46px',
    height: '46px',
    borderRadius: '12px',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    fontWeight: 800,
    fontSize: '1rem',
    color: '#fff',
    flexShrink: 0,
    boxShadow: '0 4px 12px rgba(0,0,0,0.4)',
  },
  memberInfo: {
    display: 'flex',
    flexDirection: 'column',
    gap: '0.2rem',
    minWidth: 0,
  },
  memberName: {
    fontSize: '1.05rem',
    fontWeight: 700,
    color: '#fff',
    letterSpacing: '-0.01em',
  },
  memberRole: {
    fontSize: '0.78rem',
    color: 'var(--text-muted)',
    fontWeight: 500,
  },
  emailLink: {
    display: 'inline-flex',
    alignItems: 'center',
    gap: '0.45rem',
    textDecoration: 'none',
    color: 'var(--text-secondary)',
    fontSize: '0.82rem',
    marginTop: '0.2rem',
    transition: 'color 0.15s ease',
  },
  emailText: {
    overflow: 'hidden',
    textOverflow: 'ellipsis',
    whiteSpace: 'nowrap',
  },
  copyBtn: {
    display: 'inline-flex',
    alignItems: 'center',
    gap: '0.4rem',
    padding: '0.45rem 0.8rem',
    borderRadius: '8px',
    border: '1px solid',
    fontSize: '0.78rem',
    fontWeight: 600,
    cursor: 'pointer',
    flexShrink: 0,
    transition: 'all 0.2s ease',
  },
  institutionCard: {
    backgroundColor: '#0d0f17',
    border: '1px solid rgba(245, 197, 24, 0.18)',
    borderRadius: '12px',
    padding: '1.25rem',
    marginTop: '0.5rem',
    display: 'flex',
    flexDirection: 'column',
    gap: '0.5rem',
  },
  institutionHeader: {
    display: 'flex',
    alignItems: 'center',
    gap: '0.5rem',
  },
  institutionTitle: {
    fontSize: '0.82rem',
    fontWeight: 700,
    color: 'var(--accent-gold)',
    textTransform: 'uppercase',
    letterSpacing: '0.04em',
  },
  institutionText: {
    fontSize: '0.85rem',
    color: 'var(--text-secondary)',
    lineHeight: 1.5,
  },
  locationRow: {
    display: 'flex',
    alignItems: 'center',
    gap: '0.4rem',
    fontSize: '0.78rem',
    color: 'var(--text-muted)',
    marginTop: '0.2rem',
  },
  formContainer: {
    backgroundColor: '#12141c',
    border: '1px solid var(--border-subtle)',
    borderRadius: '16px',
    padding: '2rem',
    boxShadow: 'var(--shadow-md)',
  },
  formHeader: {
    display: 'flex',
    alignItems: 'center',
    gap: '0.9rem',
    marginBottom: '1.75rem',
    paddingBottom: '1.25rem',
    borderBottom: '1px solid var(--border-subtle)',
  },
  formIcon: {
    width: '42px',
    height: '42px',
    borderRadius: '10px',
    backgroundColor: 'rgba(229, 9, 20, 0.12)',
    border: '1px solid rgba(229, 9, 20, 0.25)',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  formTitle: {
    fontSize: '1.3rem',
    fontWeight: 700,
    color: '#fff',
    letterSpacing: '-0.02em',
  },
  formDesc: {
    fontSize: '0.85rem',
    color: 'var(--text-muted)',
    marginTop: '0.15rem',
  },
  form: {
    display: 'flex',
    flexDirection: 'column',
    gap: '1.25rem',
  },
  inputGroup: {
    display: 'flex',
    flexDirection: 'column',
    gap: '0.45rem',
  },
  label: {
    fontSize: '0.82rem',
    fontWeight: 600,
    color: 'var(--text-secondary)',
  },
  requiredStar: {
    color: 'var(--accent-crimson)',
  },
  inputWrapper: {
    position: 'relative',
    display: 'flex',
    alignItems: 'center',
  },
  inputIcon: {
    position: 'absolute',
    left: '1rem',
    pointerEvents: 'none',
  },
  input: {
    width: '100%',
    padding: '0.75rem 1rem 0.75rem 2.6rem',
    backgroundColor: '#0a0b0e',
    border: '1px solid var(--border-subtle)',
    borderRadius: '8px',
    color: '#fff',
    fontSize: '0.88rem',
    outline: 'none',
    transition: 'border-color 0.2s ease, box-shadow 0.2s ease',
  },
  textarea: {
    width: '100%',
    padding: '0.85rem 1rem',
    backgroundColor: '#0a0b0e',
    border: '1px solid var(--border-subtle)',
    borderRadius: '8px',
    color: '#fff',
    fontSize: '0.88rem',
    outline: 'none',
    resize: 'vertical',
    fontFamily: 'inherit',
    lineHeight: 1.5,
    transition: 'border-color 0.2s ease, box-shadow 0.2s ease',
  },
  submitBtn: {
    marginTop: '0.5rem',
    padding: '0.85rem 1.5rem',
    fontSize: '0.92rem',
    fontWeight: 700,
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    gap: '0.5rem',
    width: '100%',
    cursor: 'pointer',
  },
  noticeBox: {
    marginTop: '1.25rem',
    backgroundColor: 'rgba(0, 210, 211, 0.05)',
    border: '1px solid rgba(0, 210, 211, 0.2)',
    borderRadius: '8px',
    padding: '0.75rem 1rem',
    display: 'flex',
    gap: '0.65rem',
    alignItems: 'flex-start',
  },
  noticeText: {
    fontSize: '0.78rem',
    color: 'var(--text-secondary)',
    lineHeight: 1.45,
  },
};

export default ContactUsPage;
