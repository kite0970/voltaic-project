export function nextSupplyToggle(masterOn, supplyEnabled) {
  const outputOn = masterOn && supplyEnabled !== false;
  const nextOn = !outputOn;
  return { outputEnabled: nextOn, masterOn: nextOn };
}
