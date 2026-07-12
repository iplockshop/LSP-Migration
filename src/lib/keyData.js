import carKeys from "@/data/keys/car_keys.json"
import standardKeys from "@/data/keys/standard_keys.json"

export const KEY_CATEGORIES = {
  cars: {
    label: "Car Keys",
    data: carKeys,
  },
  standard: {
    label: "Standard Keys",
    data: standardKeys,
  },
}

// helpers
export function getMakes(keys) {
  return [...new Set(keys.map(k => k.make))].sort()
}

export function getKeywaysByMake(keys, make) {
  return keys.filter(k => k.make === make)
}

export function findKey(keys, make, keyway) {
  return keys.find(
    k => k.make === make && k.keyway === keyway
  )
}
