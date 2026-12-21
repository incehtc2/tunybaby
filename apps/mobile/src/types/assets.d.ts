// Görsel importları (Metro bunları sayısal kaynak kimliğine çevirir; expo-image ve Image kabul eder).
declare module '*.png' {
  const source: number;
  export default source;
}
declare module '*.webp' {
  const source: number;
  export default source;
}
