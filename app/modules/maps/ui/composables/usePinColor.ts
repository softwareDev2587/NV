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
      border: 'border-red-500',
      bg: 'bg-red-50',
      icon: 'text-red-500',
      activeBorder: 'border-red-600',
      activeBg: 'bg-red-100',
      activeIcon: 'text-red-600'
    },
    'assigned-to-other': {
      border: 'border-orange-500',
      bg: 'bg-orange-50',
      icon: 'text-orange-500',
      activeBorder: 'border-orange-600',
      activeBg: 'bg-orange-100',
      activeIcon: 'text-orange-600'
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
