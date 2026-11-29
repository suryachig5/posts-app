import classNames from 'classnames'

import type { ReactNode } from 'react'

import styles from './FilterButton.module.scss'

interface FilterButtonProps {
  icon: ReactNode
  text: string
  selected: boolean
  onClick: () => void
}

/**
 * Renders a filter option with the passed icon and label and exposes its selected state
 * to assistive technology.
 */
export function FilterButton(props: FilterButtonProps) {
  const { icon, text, selected, onClick } = props

  return (
    <button
      type="button"
      className={classNames(styles.button, { [styles.selected]: selected })}
      aria-pressed={selected}
      onClick={onClick}
    >
      <span className={styles.icon} aria-hidden="true">
        {icon}
      </span>
      {text}
    </button>
  )
}
