import { shareWithEveryone } from '@ticketsplit/split-core';
import {
  addLine,
  addPerson,
  emptyBill,
  isBlank,
  removeLine,
  removePerson,
  renameBill,
  renamePerson,
  setTip,
  updateAssignments,
  updateLine,
} from './bill-editing';

const start = emptyBill('b1', 'Cena', '2026-12-10T21:00:00.000Z');

describe('bill editing', () => {
  it('starts empty, in euros, with no tip', () => {
    expect(start).toEqual({
      id: 'b1',
      title: 'Cena',
      createdAt: '2026-12-10T21:00:00.000Z',
      currency: 'EUR',
      people: [],
      lines: [],
      assignments: {},
      tip: { kind: 'none' },
    });
    expect(isBlank(start)).toBe(true);
  });

  it('adds people with trimmed names and ignores blank ones', () => {
    let bill = addPerson(start, { id: 'ana', name: '  Ana ' });
    bill = addPerson(bill, { id: 'x', name: '   ' });
    expect(bill.people).toEqual([{ id: 'ana', name: 'Ana' }]);
    expect(isBlank(bill)).toBe(false);
  });

  it('renames the bill and a person', () => {
    let bill = addPerson(start, { id: 'ana', name: 'Ana' });
    bill = renamePerson(renameBill(bill, 'Comida'), 'ana', 'Ana M.');
    expect(bill.title).toBe('Comida');
    expect(bill.people[0].name).toBe('Ana M.');
  });

  it('adds and edits lines, keeping quantity a whole number of at least 1', () => {
    let bill = addLine(start, 'l1', { description: ' Pan ', quantity: 0, totalCents: 150 });
    expect(bill.lines).toEqual([{ id: 'l1', description: 'Pan', quantity: 1, totalCents: 150 }]);
    bill = updateLine(bill, 'l1', { description: 'Pan', quantity: 2.4, totalCents: 300 });
    expect(bill.lines).toEqual([{ id: 'l1', description: 'Pan', quantity: 2, totalCents: 300 }]);
  });

  it('removing a person takes their shares; a line left with nobody becomes unassigned', () => {
    let bill = addPerson(addPerson(start, { id: 'ana', name: 'Ana' }), {
      id: 'luis',
      name: 'Luis',
    });
    bill = addLine(bill, 'wine', { description: 'Vino', quantity: 1, totalCents: 1800 });
    bill = addLine(bill, 'cake', { description: 'Tarta', quantity: 1, totalCents: 500 });
    bill = updateAssignments(bill, (a) => shareWithEveryone(a, 'wine', bill.people));
    bill = updateAssignments(bill, (a) => ({ ...a, cake: { luis: 1 } }));

    const withoutLuis = removePerson(bill, 'luis');
    expect(withoutLuis.people.map((p) => p.id)).toEqual(['ana']);
    expect(withoutLuis.assignments).toEqual({ wine: { ana: 1 } });
  });

  it('removing a line takes its assignments', () => {
    let bill = addLine(start, 'l1', { description: 'Pan', quantity: 1, totalCents: 150 });
    bill = updateAssignments(bill, () => ({ l1: { ana: 1 } }));
    bill = removeLine(bill, 'l1');
    expect(bill.lines).toEqual([]);
    expect(bill.assignments).toEqual({});
  });

  it('sets the tip', () => {
    expect(setTip(start, { kind: 'percent', percent: 10 }).tip).toEqual({
      kind: 'percent',
      percent: 10,
    });
  });

  it('never mutates the bill it is given', () => {
    const frozen = Object.freeze({ ...start, people: Object.freeze([]) as never });
    expect(() => addPerson(frozen, { id: 'a', name: 'A' })).not.toThrow();
  });
});
