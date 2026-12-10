export function nextSupplyToggle(masterOn, supplyEnabled) {
  const outputOn = masterOn && supplyEnabled !== false;
  return { outputEnabled: !outputOn, masterOn: true };
}
