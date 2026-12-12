export interface Contributor {
  /** GitHub handle used in github.com/<login>. */
  readonly login: string
  /** Display name shown on the card. */
  readonly name: string
  /** GitHub avatar URL. */
  readonly avatar: string
  /** GitHub profile URL. */
  readonly url: string
  /** Optional localized title / 称号 slot. */
  readonly title?: {
    readonly en: string
    readonly zh: string
  }
}

export const CONTRIBUTORS: readonly Contributor[] = [
  {
    login: "oxdingzg",
    name: "0xdingzg",
    avatar: "https://avatars.githubusercontent.com/u/118590032?v=4&s=240",
    url: "https://github.com/oxdingzg",
  },
  {
    login: "0xdtee",
    name: "0xdtee",
    avatar: "https://avatars.githubusercontent.com/u/312484298?v=4&s=240",
    url: "https://github.com/0xdtee",
    title: {
      en: "Tom Cat",
      zh: "汤姆猫",
    },
  },
  {
    login: "Burakceliks",
    name: "Burak Celik",
    avatar: "https://avatars.githubusercontent.com/u/131697961?v=4&s=240",
    url: "https://github.com/Burakceliks",
  },
]
