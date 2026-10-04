import { process as processContent } from '../content/site.js'
import Reveal from './Reveal.jsx'
import styles from './Process.module.css'

export default function Process() {
  return (
    <section className="section" id="process">
      <div className="container">
        <Reveal className={styles.head}>
          <span className="eyebrow">Крок за кроком</span>
          <h2 className="section-title">{processContent.title}</h2>
          <p className="section-subtitle">{processContent.subtitle}</p>
        </Reveal>

        <ol className={styles.steps}>
          {processContent.steps.map((step, index) => (
            <Reveal as="li" key={step.title} delay={index * 90} className={styles.step}>
              <span className={styles.number}>{String(index + 1).padStart(2, '0')}</span>
              <h3>{step.title}</h3>
              <p>{step.text}</p>
            </Reveal>
          ))}
        </ol>
      </div>
    </section>
  )
}
