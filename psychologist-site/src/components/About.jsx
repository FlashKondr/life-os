import { GraduationCap } from 'lucide-react'
import { about } from '../content/site.js'
import Reveal from './Reveal.jsx'
import styles from './About.module.css'

export default function About() {
  return (
    <section className="section" id="about">
      <div className="container">
        <div className={styles.grid}>
          <Reveal className={styles.main}>
            <span className="eyebrow">{about.title}</span>
            <h2 className="section-title">{about.lead}</h2>

            <div className={styles.paragraphs}>
              {about.paragraphs.map((text) => (
                <p key={text.slice(0, 24)}>{text}</p>
              ))}
            </div>

            <ul className={styles.principles}>
              {about.principles.map((item) => (
                <li key={item.title}>
                  <strong>{item.title}</strong>
                  <span>{item.text}</span>
                </li>
              ))}
            </ul>
          </Reveal>

          <Reveal className={`card ${styles.credentials}`} delay={120}>
            <h3 className={styles.credentialsTitle}>
              <GraduationCap size={20} aria-hidden="true" />
              Освіта та кваліфікація
            </h3>
            <ul>
              {about.credentials.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
          </Reveal>
        </div>
      </div>
    </section>
  )
}
