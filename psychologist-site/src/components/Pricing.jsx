import { Check, Info } from 'lucide-react'
import { pricing } from '../content/site.js'
import Reveal from './Reveal.jsx'
import styles from './Pricing.module.css'

export default function Pricing() {
  return (
    <section className="section section--alt" id="pricing">
      <div className="container">
        <Reveal className={styles.head}>
          <span className="eyebrow">Прозоро й без сюрпризів</span>
          <h2 className="section-title">{pricing.title}</h2>
          <p className="section-subtitle">{pricing.subtitle}</p>
        </Reveal>

        <div className={styles.grid}>
          {pricing.plans.map((plan, index) => (
            <Reveal
              key={plan.name}
              delay={index * 90}
              className={['card', styles.plan, plan.featured ? styles.featured : '']
                .filter(Boolean)
                .join(' ')}
            >
              {plan.featured && <span className={styles.tag}>Найчастіше обирають</span>}
              <h3 className={styles.name}>{plan.name}</h3>
              <p className={styles.price}>{plan.price}</p>
              <p className={styles.duration}>{plan.duration}</p>

              <ul className={styles.features}>
                {plan.features.map((feature) => (
                  <li key={feature}>
                    <Check size={16} aria-hidden="true" />
                    {feature}
                  </li>
                ))}
              </ul>

              <a
                href="#contact"
                className={`btn ${plan.featured ? 'btn--primary' : 'btn--ghost'} ${styles.action}`}
              >
                Обрати
              </a>
            </Reveal>
          ))}
        </div>

        <Reveal className={styles.note}>
          <Info size={18} aria-hidden="true" />
          <p>{pricing.note}</p>
        </Reveal>
      </div>
    </section>
  )
}
