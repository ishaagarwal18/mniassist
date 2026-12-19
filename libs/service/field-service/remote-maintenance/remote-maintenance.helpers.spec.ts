import { describe, expect, it } from 'vitest';

import { actionLabel, stringList, telemetryReadings } from './remote-maintenance';

describe('telemetryReadings', () => {
  it('labels the sensors it knows, with their units', () => {
    const r = telemetryReadings(JSON.stringify({ temp_c: 71, bus_voltage: 538, fan_rpm: 1200 }));
    expect(r).toEqual([
      { key: 'temp_c', label: 'Temperature', value: '71°C' },
      { key: 'bus_voltage', label: 'DC bus voltage', value: '538 V' },
      { key: 'fan_rpm', label: 'Fan speed', value: '1200 rpm' },
    ]);
  });

  it('shows a sensor it does not know by its own name, made readable', () => {
    const r = telemetryReadings(
      JSON.stringify({ coolant_flow: 4.5, 'oil-level': 'low', inletPressure: 3 }),
    );
    expect(r.map((x) => [x.label, x.value])).toEqual([
      ['Coolant flow', '4.5'],
      ['Oil level', 'low'],
      ['Inlet pressure', '3'],
    ]);
  });

  it('leaves out values that are not numbers or text', () => {
    const r = telemetryReadings(
      JSON.stringify({ temp_c: 50, nested: { a: 1 }, list: [1], flag: true, gone: null }),
    );
    expect(r.map((x) => x.key)).toEqual(['temp_c']);
  });

  it('gives nothing for a missing, broken or non-object snapshot', () => {
    expect(telemetryReadings(null)).toEqual([]);
    expect(telemetryReadings(undefined)).toEqual([]);
    expect(telemetryReadings('')).toEqual([]);
    expect(telemetryReadings('not json')).toEqual([]);
    expect(telemetryReadings('[1,2]')).toEqual([]);
    expect(telemetryReadings('"text"')).toEqual([]);
    expect(telemetryReadings('null')).toEqual([]);
  });
});

describe('stringList', () => {
  it('reads a JSON list and drops blank entries', () => {
    expect(stringList('["Check the fan"," ","Reset the drive"]')).toEqual([
      'Check the fan',
      'Reset the drive',
    ]);
  });

  it('turns other values into text, and a plain string into one item', () => {
    expect(stringList('[1,2]')).toEqual(['1', '2']);
    expect(stringList('"Replace the filter"')).toEqual(['Replace the filter']);
    expect(stringList('Replace the filter')).toEqual(['Replace the filter']);
  });

  it('gives nothing for nothing', () => {
    expect(stringList(null)).toEqual([]);
    expect(stringList(undefined)).toEqual([]);
    expect(stringList('')).toEqual([]);
    expect(stringList('[]')).toEqual([]);
  });
});

describe('actionLabel', () => {
  it('turns a code name into a sentence', () => {
    expect(actionLabel('CustomerConfirmedResolution')).toBe('Customer confirmed resolution');
    expect(actionLabel('ticket_created')).toBe('Ticket created');
  });

  it('keeps an acronym in capitals', () => {
    expect(actionLabel('IVR_Step1_Selected')).toBe('IVR step1 selected');
  });

  it('copes with a single word and with extra spaces', () => {
    expect(actionLabel('Escalated')).toBe('Escalated');
    expect(actionLabel('  retry__sent ')).toBe('Retry sent');
  });
});
