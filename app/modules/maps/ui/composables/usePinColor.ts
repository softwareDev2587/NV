import type { Place } from '../../domain'

export type PinStatus = 'my-client' | 'client' | 'assigned-to-me' | 'assigned-to-other' | 'default'

export function usePinColor() {
  const { user } = useUserSession()

  const getPinStatus = (prospect: Place): PinStatus => {
    const isMyProspect = prospect.commercialEmail === user.value?.email

    if (prospect.isClient && isMyProspect) return 'my-client'
    if (prospect.isClient) return 'client'
    if (isMyProspect) return 'assigned-to-me'
    if (prospect.commercialEmail) return 'assigned-to-other'
    return 'default'
  }

  const pinColors: Record<
    PinStatus,
    {
      border: string
      bg: string
      icon: string
      activeBorder: string
      activeBg: string
      activeIcon: string
    }
  > = {
    'my-client': {
      border: 'border-blue-500',
      bg: 'bg-blue-50',
      icon: 'text-blue-500',
      activeBorder: 'border-blue-600',
      activeBg: 'bg-blue-100',
      activeIcon: 'text-blue-600'
    },
    client: {
      border: 'border-green-500',
      bg: 'bg-green-50',
      icon: 'text-green-500',
      activeBorder: 'border-green-600',
      activeBg: 'bg-green-100',
      activeIcon: 'text-green-600'
    },
    'assigned-to-me': {
      border: 'border-coter-500',
      bg: 'bg-coter-50',
      icon: 'text-coter-500',
      activeBorder: 'border-coter-600',
      activeBg: 'bg-coter-100',
      activeIcon: 'text-coter-600'
    },
    'assigned-to-other': {
      border: 'border-primary-500',
      bg: 'bg-primary-50',
      icon: 'text-primary-500',
      activeBorder: 'border-primary-600',
      activeBg: 'bg-primary-100',
      activeIcon: 'text-primary-600'
    },
    default: {
      border: 'border-cosec-300',
      bg: 'bg-cosec-50',
      icon: 'text-cosec-300',
      activeBorder: 'border-cosec-500',
      activeBg: 'bg-cosec-100',
      activeIcon: 'text-cosec-500'
    }
  }

  const getPinColors = (prospect: Place) => {
    const status = getPinStatus(prospect)
    return pinColors[status]
  }

  return { getPinStatus, getPinColors }
}
