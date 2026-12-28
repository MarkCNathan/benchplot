// Each preset defines two raw readings, two axis transformations, and
// an optional physical quantity derived from the fit. Example data is synthetic.
const experiments = [
  {
    id: 'pendulum', name: 'Simple pendulum', quantity: 'Gravity', symbol: 'g', unit: 'm/s²',
    columns: ['Length (cm)', '10 swings (s)'], axes: ['Length (m)', 'Period² (s²)'],
    transform: ['cmToM', 'periodSquared'], positive: [true, true],
    factor: 4 * Math.PI ** 2, inverse: true, formula: 'g = 4π² / slope',
    note: 'Measure from the pivot to the centre of the bob. Time the chosen number of complete oscillations at a small angle. The plot uses T = total time / oscillations.',
    // Tenths of a second from the timing lesson. Only simulated values are accepted.
    timingExample(tenths) {
      if (!Number.isInteger(tenths) || tenths < 180 || tenths > 220) return null;
      return [[25,10],[100,tenths/10],[225,30]];
    },
    example: [[20,9.05],[30,10.96],[40,12.82],[50,14.12],[60,15.61],[70,16.73],[80,18.05],[90,19.02]]
  },
  {
    id: 'ohm', name: 'Ohm’s law', quantity: 'Resistance', symbol: 'R', unit: 'Ω',
    columns: ['Current (mA)', 'Voltage (V)'], axes: ['Current (A)', 'Voltage (V)'],
    transform: ['milliToBase', 'identity'], positive: [false, false],
    factor: 1, inverse: false, formula: 'R = slope',
    note: 'Use readings from the same resistor at a constant temperature. Voltage is plotted against current in amperes.',
    example: [[0,0.01],[5,0.49],[10,1.02],[15,1.48],[20,2.01],[25,2.48],[30,3.03]]
  },
  {
    id: 'spring', name: 'Spring extension', quantity: 'Spring constant', symbol: 'k', unit: 'N/m',
    columns: ['Extension (cm)', 'Load (g)'], axes: ['Extension (m)', 'Force (N)'],
    transform: ['cmToM', 'gramsToNewtons'], positive: [false, false],
    factor: 1, inverse: false, formula: 'k = slope',
    note: 'Use extension relative to the unloaded length, within the elastic range. Enter the total suspended mass. Force uses g = 9.81 m/s².',
    example: [[0,0],[2.4,50],[4.9,100],[7.5,150],[9.7,200],[12.3,250],[14.8,300]]
  },
  {
    id: 'rc', name: 'RC discharge', quantity: 'Time constant', symbol: 'τ', unit: 's',
    columns: ['Time (s)', 'Voltage (V)'], axes: ['Time (s)', 'ln(V / 1 V)'],
    transform: ['identity', 'naturalLog'], positive: [false, true],
    factor: -1, inverse: true, formula: 'τ = −1 / slope',
    note: 'Start timing at discharge. Enter positive voltages above the noise floor. The natural log makes exponential decay a straight line.',
    example: [[0,5],[1,3.57],[2,2.59],[3,1.82],[4,1.34],[5,0.92],[6,0.69],[7,0.48]]
  },
  {
    id: 'linear', name: 'Custom linear fit', quantity: 'Gradient', symbol: 'm', unit: '',
    columns: ['x', 'y'], axes: ['x', 'y'], transform: ['identity','identity'],
    positive: [false,false], factor: 1, inverse: false, formula: 'm = Δy / Δx',
    note: 'Enter paired readings in consistent units. The slope has units of y per unit of x. No unit conversion is applied.',
    example: [[1,2.1],[2,2.9],[3,4.2],[4,4.9],[5,6.1],[6,6.8]]
  }
];
if (typeof module !== 'undefined') module.exports = experiments;
