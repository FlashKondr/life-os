import { useState } from 'react'
import { Plus } from 'lucide-react'
import { faq } from '../content/site.js'
import Reveal from './Reveal.jsx'
import styles from './Faq.module.css'

export default function Faq() {
  const [openIndex, setOpenIndex] = useState(0)

  return (
    <section className="section section--alt" id="faq">
      <div className={`container ${styles.layout}`}>
        <Reveal className={styles.head}>
          <span className="eyebrow">Відповіді</span>
          <h2 className="section-title">{faq.title}</h2>
          <p className="section-subtitle">
            Не знайшли своє питання? Напишіть — відповім особисто.
          </p>
        </Reveal>

        <Reveal className={styles.list} delay={100}>
          {faq.items.map((item, index) => {
            const isOpen = openIndex === index
            const panelId = `faq-panel-${index}`
            const buttonId = `faq-button-${index}`

            return (
              <div
                key={item.q}
                className={[styles.item, isOpen ? styles.itemOpen : ''].filter(Boolean).join(' ')}
              >
                <h3 className={styles.questionHeading}>
                  <button
                    type="button"
                    id={buttonId}
                    className={styles.question}
                    aria-expanded={isOpen}
                    aria-controls={panelId}
                    onClick={() => setOpenIndex(isOpen ? -1 : index)}
                  >
                    <span>{item.q}</span>
                    <Plus size={20} aria-hidden="true" className={styles.chevron} />
                  </button>
                </h3>

                <div
                  id={panelId}
                  role="region"
                  aria-labelledby={buttonId}
                  className={styles.panel}
                  hidden={!isOpen}
                >
                  <p>{item.a}</p>
                </div>
              </div>
            )
          })}
        </Reveal>
      </div>
    </section>
  )
}
