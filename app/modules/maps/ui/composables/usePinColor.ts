import type { Place } from '../../domain'

export type PinStatus = 'client' | 'assigned-to-me' | 'default'

export function usePinColor() {
  const { user } = useUserSession()

  const getPinStatus = (prospect: Place): PinStatus => {
    if (prospect.isClient) return 'client'
    if (prospect.commercialEmail && prospect.commercialEmail === user.value?.email) return 'assigned-to-me'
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
    client: {
      border: 'border-green-500',
      bg: 'bg-green-50',
      icon: 'text-green-500',
      activeBorder: 'border-green-600',
      activeBg: 'bg-green-100',
      activeIcon: 'text-green-600'
    },
    'assigned-to-me': {
      border: 'border-blue-500',
      bg: 'bg-blue-50',
      icon: 'text-blue-500',
      activeBorder: 'border-blue-600',
      activeBg: 'bg-blue-100',
      activeIcon: 'text-blue-600'
    },
    default: {
      border: 'border-gray-400',
      bg: 'bg-gray-50',
      icon: 'text-gray-400',
      activeBorder: 'border-gray-600',
      activeBg: 'bg-gray-100',
      activeIcon: 'text-gray-600'
    }
  }

  const getPinColors = (prospect: Place) => {
    const status = getPinStatus(prospect)
    return pinColors[status]
  }

  return { getPinStatus, getPinColors }
}
