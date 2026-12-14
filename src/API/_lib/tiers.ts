// the json() output tiers, smallest first. each tier only adds keys to the one before it
const tiers = ['xs', 'sm', 'md', 'lg', 'xl']

// anything that isn't a tier - including the old json({...}) options object - means the default
const normalize = (format: unknown) => {
  if (typeof format === 'string' && tiers.includes(format)) {
    return format
  }
  return 'lg'
}

// is this format at or above the given tier?
const atLeast = (format: unknown, tier: string) => tiers.indexOf(normalize(format)) >= tiers.indexOf(tier)

export { normalize, atLeast }
