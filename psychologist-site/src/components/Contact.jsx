import { useState } from 'react'
import { AtSign, Instagram, LifeBuoy, Phone, Send } from 'lucide-react'
import { contactSection, contacts, emergency, person } from '../content/site.js'
import Reveal from './Reveal.jsx'
import styles from './Contact.module.css'

const EMPTY_FORM = { name: '', email: '', message: '' }

function validate(values) {
  const errors = {}
  if (!values.name.trim()) errors.name = 'Напишіть, як до вас звертатися.'
  if (!values.email.trim()) {
    errors.email = 'Вкажіть пошту або телефон для зв’язку.'
  }
  if (values.message.trim().length < 10) {
    errors.message = 'Кілька речень допоможуть мені краще підготуватись.'
  }
  return errors
}

export default function Contact() {
  const [values, setValues] = useState(EMPTY_FORM)
  const [errors, setErrors] = useState({})
  const [status, setStatus] = useState('idle')

  const handleChange = (event) => {
    const { name, value } = event.target
    setValues((previous) => ({ ...previous, [name]: value }))
    setErrors((previous) => ({ ...previous, [name]: undefined }))
  }

  const handleSubmit = async (event) => {
    event.preventDefault()

    const nextErrors = validate(values)
    setErrors(nextErrors)
    if (Object.keys(nextErrors).length > 0) return

    // Без налаштованого ендпоінта форма просто відкриє поштовий клієнт.
    if (!contacts.formEndpoint) {
      const subject = encodeURIComponent(`Запит на консультацію — ${values.name}`)
      const body = encodeURIComponent(
        `Ім'я: ${values.name}\nКонтакт: ${values.email}\n\n${values.message}`,
      )
      window.location.href = `mailto:${contacts.email}?subject=${subject}&body=${body}`
      setStatus('mail')
      return
    }

    setStatus('sending')
    try {
      const response = await fetch(contacts.formEndpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify(values),
      })
      if (!response.ok) throw new Error('Request failed')
      setValues(EMPTY_FORM)
      setStatus('success')
    } catch {
      setStatus('error')
    }
  }

  return (
    <section className="section" id="contact">
      <div className="container">
        <div className={styles.grid}>
          <Reveal className={styles.info}>
            <span className="eyebrow">Контакти</span>
            <h2 className="section-title">{contactSection.title}</h2>
            <p className="section-subtitle">{contactSection.subtitle}</p>

            <ul className={styles.channels}>
              <li>
                <a href={`tel:${contacts.phoneHref}`}>
                  <Phone size={18} aria-hidden="true" />
                  <span>
                    <small>Телефон</small>
                    {contacts.phone}
                  </span>
                </a>
              </li>
              <li>
                <a href={`mailto:${contacts.email}`}>
                  <AtSign size={18} aria-hidden="true" />
                  <span>
                    <small>Пошта</small>
                    {contacts.email}
                  </span>
                </a>
              </li>
              <li>
                <a href={contacts.telegram} target="_blank" rel="noreferrer noopener">
                  <Send size={18} aria-hidden="true" />
                  <span>
                    <small>Telegram</small>
                    Написати в месенджер
                  </span>
                </a>
              </li>
              <li>
                <a href={contacts.instagram} target="_blank" rel="noreferrer noopener">
                  <Instagram size={18} aria-hidden="true" />
                  <span>
                    <small>Instagram</small>
                    Про психологію простою мовою
                  </span>
                </a>
              </li>
            </ul>

            <div className={styles.emergency} role="note">
              <LifeBuoy size={20} aria-hidden="true" />
              <div>
                <strong>{emergency.title}</strong>
                <p>{emergency.text}</p>
              </div>
            </div>
          </Reveal>

          <Reveal className={`card ${styles.formCard}`} delay={120}>
            <form onSubmit={handleSubmit} noValidate>
              <div className={styles.field}>
                <label htmlFor="name">Ім’я</label>
                <input
                  id="name"
                  name="name"
                  type="text"
                  autoComplete="name"
                  value={values.name}
                  onChange={handleChange}
                  aria-invalid={Boolean(errors.name)}
                  aria-describedby={errors.name ? 'name-error' : undefined}
                  placeholder="Як до вас звертатися?"
                />
                {errors.name && (
                  <p className={styles.error} id="name-error">
                    {errors.name}
                  </p>
                )}
              </div>

              <div className={styles.field}>
                <label htmlFor="email">Пошта або телефон</label>
                <input
                  id="email"
                  name="email"
                  type="text"
                  autoComplete="email"
                  value={values.email}
                  onChange={handleChange}
                  aria-invalid={Boolean(errors.email)}
                  aria-describedby={errors.email ? 'email-error' : undefined}
                  placeholder="name@mail.com або +380…"
                />
                {errors.email && (
                  <p className={styles.error} id="email-error">
                    {errors.email}
                  </p>
                )}
              </div>

              <div className={styles.field}>
                <label htmlFor="message">З чим хочете попрацювати?</label>
                <textarea
                  id="message"
                  name="message"
                  rows={5}
                  value={values.message}
                  onChange={handleChange}
                  aria-invalid={Boolean(errors.message)}
                  aria-describedby={errors.message ? 'message-error' : undefined}
                  placeholder="Кілька речень про те, що зараз відбувається у вашому житті."
                />
                {errors.message && (
                  <p className={styles.error} id="message-error">
                    {errors.message}
                  </p>
                )}
              </div>

              <button
                type="submit"
                className={`btn btn--primary ${styles.submit}`}
                disabled={status === 'sending'}
              >
                {status === 'sending' ? 'Надсилаю…' : 'Надіслати заявку'}
              </button>

              <p className={styles.note}>{contactSection.formNote}</p>

              <p className={styles.status} role="status" aria-live="polite">
                {status === 'success' && 'Дякую! Я отримала ваше повідомлення і скоро відповім.'}
                {status === 'mail' &&
                  'Відкрився ваш поштовий клієнт — залишилось натиснути «Надіслати».'}
                {status === 'error' &&
                  `Не вдалося надіслати. Напишіть, будь ласка, напряму: ${contacts.email}`}
              </p>
            </form>
          </Reveal>
        </div>

        <p className={styles.signature}>
          {person.fullName} · {person.location}
        </p>
      </div>
    </section>
  )
}
