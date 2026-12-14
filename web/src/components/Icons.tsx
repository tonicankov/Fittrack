// Small line icons, drawn on a 24-unit grid. They inherit the text colour.

import type { ReactNode, SVGProps } from 'react'

type IconProps = SVGProps<SVGSVGElement> & { size?: number }

function Icon({ size = 22, children, ...rest }: IconProps & { children: ReactNode }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
      {...rest}
    >
      {children}
    </svg>
  )
}

export const FeedIcon = (p: IconProps) => (
  <Icon {...p}>
    <path d="M4 5h16M4 12h16M4 19h10" />
  </Icon>
)

export const PlusCircleIcon = (p: IconProps) => (
  <Icon {...p}>
    <circle cx="12" cy="12" r="9" />
    <path d="M12 8v8M8 12h8" />
  </Icon>
)

export const ChartIcon = (p: IconProps) => (
  <Icon {...p}>
    <path d="M4 20V10M10 20V4M16 20v-7M22 20H2" />
  </Icon>
)

export const PeopleIcon = (p: IconProps) => (
  <Icon {...p}>
    <circle cx="9" cy="8" r="3.5" />
    <path d="M2.5 20c.6-3.6 3.2-5.5 6.5-5.5s5.9 1.9 6.5 5.5" />
    <path d="M16 4.6a3.5 3.5 0 0 1 0 6.8M18 14.8c2 .7 3.2 2.4 3.5 5.2" />
  </Icon>
)

export const PersonIcon = (p: IconProps) => (
  <Icon {...p}>
    <circle cx="12" cy="8" r="4" />
    <path d="M4 21c.8-4 3.9-6 8-6s7.2 2 8 6" />
  </Icon>
)

export const PlusIcon = (p: IconProps) => (
  <Icon {...p}>
    <path d="M12 5v14M5 12h14" />
  </Icon>
)

export const CheckIcon = (p: IconProps) => (
  <Icon {...p}>
    <path d="M5 12.5l4.5 4.5L19 7.5" />
  </Icon>
)

export const CloseIcon = (p: IconProps) => (
  <Icon {...p}>
    <path d="M6 6l12 12M18 6L6 18" />
  </Icon>
)

export const InfoIcon = (p: IconProps) => (
  <Icon {...p}>
    <circle cx="12" cy="12" r="9" />
    <path d="M12 11v6M12 7.5v.5" />
  </Icon>
)

export const ChevronLeftIcon = (p: IconProps) => (
  <Icon {...p}>
    <path d="M15 5l-7 7 7 7" />
  </Icon>
)

export const ChevronRightIcon = (p: IconProps) => (
  <Icon {...p}>
    <path d="M9 5l7 7-7 7" />
  </Icon>
)

export const SearchIcon = (p: IconProps) => (
  <Icon {...p}>
    <circle cx="11" cy="11" r="6.5" />
    <path d="M16 16l5 5" />
  </Icon>
)

export const ClockIcon = (p: IconProps) => (
  <Icon {...p}>
    <circle cx="12" cy="12" r="9" />
    <path d="M12 7v5l3 2" />
  </Icon>
)

export const PencilIcon = (p: IconProps) => (
  <Icon {...p}>
    <path d="M4 20l1-4L16 5l3 3L8 19l-4 1zM14 7l3 3" />
  </Icon>
)

export const CameraIcon = (p: IconProps) => (
  <Icon {...p}>
    <path d="M4 8h3l2-3h6l2 3h3v11H4z" />
    <circle cx="12" cy="13" r="3.5" />
  </Icon>
)

/** A barbell: strength. */
export const BarbellIcon = (p: IconProps) => (
  <Icon {...p}>
    <path d="M2 12h20M5 7v10M8 5v14M16 5v14M19 7v10" />
  </Icon>
)

/** A figure doing a pull-up: calisthenics. */
export const PullUpIcon = (p: IconProps) => (
  <Icon {...p}>
    <path d="M3 3h18M7 3v4l3 3M17 3v4l-3 3" />
    <circle cx="12" cy="9" r="1.8" />
    <path d="M12 11v6M12 17l-2.5 4M12 17l2.5 4" />
  </Icon>
)

/** A running figure: cardio. */
export const RunIcon = (p: IconProps) => (
  <Icon {...p}>
    <circle cx="15" cy="4.5" r="2" />
    <path d="M6 11l3-3h5l-2 5 3 3v5M12 13l-4 3-4-1M14 8l3 3h3" />
  </Icon>
)

export const FlameIcon = (p: IconProps) => (
  <Icon {...p}>
    <path d="M12 21c-3.9 0-6.5-2.6-6.5-6.2 0-3.5 2.6-5.6 3.9-8.3.5 1.6 1.4 2.7 2.6 3.3.2-2.8 1.5-5.3 3.5-6.8-.3 2.9 1 4.9 2.4 6.7 1.1 1.4 1.6 3 1.6 5.1 0 3.6-2.6 6.2-7.5 6.2z" />
    <path d="M12 21c-1.7 0-2.8-1.2-2.8-2.8 0-1.8 1.4-2.6 2.1-4 .9 1.3 3.5 2 3.5 4 0 1.6-1.1 2.8-2.8 2.8z" />
  </Icon>
)

/** A drumstick: protein. */
export const ProteinIcon = (p: IconProps) => (
  <Icon {...p}>
    <path d="M14.5 3.5a6 6 0 0 1 6 6c0 3.3-2.7 6-6 6-1 0-1.8-.2-2.6-.6L9 17.8" />
    <path d="M14.5 3.5a6 6 0 0 0-6 6c0 1 .2 1.8.6 2.6L6.2 15" />
    <path d="M6.2 15a2.2 2.2 0 1 0-2.4 2.8 2.2 2.2 0 1 0 2.8 2.4L9 17.8" />
  </Icon>
)

/** An ear of wheat: carbs. */
export const CarbsIcon = (p: IconProps) => (
  <Icon {...p}>
    <path d="M12 22V9" />
    <path d="M12 9c-2.2 0-3.5-1.6-3.5-3.8C10.7 5.2 12 6.8 12 9zM12 9c2.2 0 3.5-1.6 3.5-3.8C13.3 5.2 12 6.8 12 9z" />
    <path d="M12 14c-2.2 0-3.5-1.6-3.5-3.8 2.2 0 3.5 1.6 3.5 3.8zM12 14c2.2 0 3.5-1.6 3.5-3.8-2.2 0-3.5 1.6-3.5 3.8z" />
    <path d="M12 19c-2.2 0-3.5-1.6-3.5-3.8 2.2 0 3.5 1.6 3.5 3.8zM12 19c2.2 0 3.5-1.6 3.5-3.8-2.2 0-3.5 1.6-3.5 3.8z" />
    <path d="M12 4.5V2" />
  </Icon>
)

/** A drop of oil: fat. */
export const FatIcon = (p: IconProps) => (
  <Icon {...p}>
    <path d="M12 3c3.2 4 6 7.2 6 10.6a6 6 0 0 1-12 0C6 10.2 8.8 7 12 3z" />
    <path d="M9.5 14.5a2.6 2.6 0 0 0 2.5 2.4" />
  </Icon>
)

export const UtensilsIcon = (p: IconProps) => (
  <Icon {...p}>
    <path d="M6 3v7a2 2 0 0 0 2 2v9M10 3v7a2 2 0 0 1-2 2M8 3v6" />
    <path d="M18 21V3c-2.2 1.3-3.5 4-3.5 7.5V13H18" />
  </Icon>
)

export const ScaleIcon = (p: IconProps) => (
  <Icon {...p}>
    <rect x="3" y="4" width="18" height="16" rx="4" />
    <path d="M8.5 9.5a5 5 0 0 1 7 0M12 9.5l1.5-1.8" />
  </Icon>
)

export const TargetIcon = (p: IconProps) => (
  <Icon {...p}>
    <circle cx="12" cy="12" r="9" />
    <circle cx="12" cy="12" r="5" />
    <circle cx="12" cy="12" r="1" />
  </Icon>
)

export const BookIcon = (p: IconProps) => (
  <Icon {...p}>
    <path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H20v15H6.5A2.5 2.5 0 0 0 4 20.5z" />
    <path d="M4 20.5A2.5 2.5 0 0 0 6.5 23H20v-5M8 7h8M8 11h5" />
  </Icon>
)

export const PaletteIcon = (p: IconProps) => (
  <Icon {...p}>
    <path d="M12 3a9 9 0 0 0 0 18c1.2 0 1.8-.8 1.8-1.7 0-1.3-1-1.7-1-2.8 0-1 .8-1.6 1.8-1.6H17a4 4 0 0 0 4-4c0-4.4-4-7.9-9-7.9z" />
    <circle cx="7.5" cy="11" r="1.2" />
    <circle cx="10.5" cy="7" r="1.2" />
    <circle cx="15" cy="7.5" r="1.2" />
  </Icon>
)

export const TrashIcon = (p: IconProps) => (
  <Icon {...p}>
    <path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3" />
  </Icon>
)

export const LogOutIcon = (p: IconProps) => (
  <Icon {...p}>
    <path d="M14 4h4a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2h-4M9 8l-4 4 4 4M5 12h11" />
  </Icon>
)
