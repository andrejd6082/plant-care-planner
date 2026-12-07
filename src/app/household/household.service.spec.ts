import { TestBed } from '@angular/core/testing';
import { HouseholdService } from './household.service';

describe('HouseholdService', () => {
  beforeEach(() => localStorage.clear());

  it('starts with nobody chosen', () => {
    expect(TestBed.inject(HouseholdService).current()).toBeNull();
  });

  it('remembers the choice for the next visit', () => {
    TestBed.inject(HouseholdService).choose('Dad');

    TestBed.resetTestingModule();
    expect(TestBed.inject(HouseholdService).current()).toBe('Dad');
  });

  it('ignores a stored name that is not in the household', () => {
    localStorage.setItem('plant-care.who', 'Stranger');
    expect(TestBed.inject(HouseholdService).current()).toBeNull();
  });
});
