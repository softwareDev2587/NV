export function useMatchScore() {
  const matchScoreColor = (score: number): string => {
    if (score >= 75) return 'text-green-500'
    if (score >= 50) return 'text-yellow-500'
    return 'text-red-500'
  }

  return { matchScoreColor }
}
