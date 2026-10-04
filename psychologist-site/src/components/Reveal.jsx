import { useEffect, useRef, useState } from 'react'

const supportsObserver = typeof IntersectionObserver !== 'undefined'

/**
 * Обгортка, що плавно проявляє вміст, коли він потрапляє у видиму область.
 * Анімація автоматично вимикається для користувачів із prefers-reduced-motion
 * (правило описане у global.css).
 */
export default function Reveal({ as: Tag = 'div', delay = 0, className = '', children, ...rest }) {
  const ref = useRef(null)
  const [visible, setVisible] = useState(!supportsObserver)

  useEffect(() => {
    const element = ref.current
    if (!element || !supportsObserver) return

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setVisible(true)
          observer.disconnect()
        }
      },
      { threshold: 0.12, rootMargin: '0px 0px -60px 0px' },
    )

    observer.observe(element)
    return () => observer.disconnect()
  }, [])

  return (
    <Tag
      {...rest}
      ref={ref}
      className={['reveal', visible ? 'is-visible' : '', className].filter(Boolean).join(' ')}
      style={delay ? { transitionDelay: `${delay}ms` } : undefined}
    >
      {children}
    </Tag>
  )
}
