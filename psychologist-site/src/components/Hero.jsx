import { useState } from 'react'
import { ArrowRight, MapPin, MessageCircle } from 'lucide-react'
import { contacts, heroHighlights, person } from '../content/site.js'
import styles from './Hero.module.css'

function Portrait() {
  const [failed, setFailed] = useState(!person.photo)

  if (failed) {
    return (
      <div className={styles.portraitFallback} aria-hidden="true">
        <span>{person.initials}</span>
      </div>
    )
  }

  return (
    <img
      className={styles.portraitImg}
      src={person.photo}
      alt={person.photoAlt}
      loading="eager"
      onError={() => setFailed(true)}
    />
  )
}

export default function Hero() {
  return (
    <section className={styles.hero} id="top">
      <div className={styles.glowOne} aria-hidden="true" />
      <div className={styles.glowTwo} aria-hidden="true" />

      <div className={`container ${styles.inner}`}>
        <div className={styles.text}>
          <p className={styles.location}>
            <MapPin size={15} aria-hidden="true" />
            {person.location}
          </p>

          <h1 className={styles.title}>{person.tagline}</h1>

          <p className={styles.role}>
            {person.fullName} — {person.role.toLowerCase()}
          </p>

          <p className={styles.intro}>{person.intro}</p>

          <div className={styles.actions}>
            <a href="#contact" className="btn btn--primary">
              Записатися на зустріч
              <ArrowRight size={18} aria-hidden="true" />
            </a>
            <a
              href={contacts.telegram}
              className="btn btn--ghost"
              target="_blank"
              rel="noreferrer noopener"
            >
              <MessageCircle size={18} aria-hidden="true" />
              Написати в Telegram
            </a>
          </div>

          <dl className={styles.highlights}>
            {heroHighlights.map((item) => (
              <div key={item.label}>
                <dt>{item.value}</dt>
                <dd>{item.label}</dd>
              </div>
            ))}
          </dl>
        </div>

        <div className={styles.portrait}>
          <div className={styles.portraitFrame}>
            <Portrait />
          </div>
          <p className={styles.badge}>Перша зустріч — безкоштовно</p>
        </div>
      </div>
    </section>
  )
}
