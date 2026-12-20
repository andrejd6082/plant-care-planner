import { Component, input } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Observable, Subject, of, throwError } from 'rxjs';
import { PlantService } from '../plants/plant.service';
import { Watering } from '../plants/plant';
import { Stats } from './stats';
import { WateringsChart } from './waterings-chart';
import { Week } from './weeks';

// jsdom can't draw on a canvas, so the chart itself is left out here.
@Component({ selector: 'app-waterings-chart', template: '' })
class FakeChart {
  readonly weeks = input.required<Week[]>();
}

describe('Stats', () => {
  let fixture: ComponentFixture<Stats>;
  const text = () => (fixture.nativeElement as HTMLElement).textContent ?? '';

  async function open(allRecentWaterings: () => Observable<Watering[]>) {
    TestBed.configureTestingModule({
      providers: [{ provide: PlantService, useValue: { allRecentWaterings } }],
    });
    TestBed.overrideComponent(Stats, { remove: { imports: [WateringsChart] }, add: { imports: [FakeChart] } });
    fixture = TestBed.createComponent(Stats);
    fixture.detectChanges();
  }

  it('shows the numbers in a table next to the chart', async () => {
    const wateredAt = new Date().toISOString().replace('Z', '');
    await open(() => of([{ id: 1, wateredAt, wateredBy: 'Mom', notes: null }]));
    await fixture.whenStable();
    expect(text()).toContain('1 watering in the last 8 weeks');
    const rows = (fixture.nativeElement as HTMLElement).querySelectorAll('tbody tr');
    expect(rows).toHaveLength(8);
    expect([...rows[7].querySelectorAll('td')].map((c) => c.textContent)).toEqual(['0', '1', '0', '0', '1']);
  });

  it('says it is loading, and when there is nothing to show', async () => {
    const answer = new Subject<Watering[]>();
    await open(() => answer);
    expect(text()).toContain('Loading the waterings');
    answer.next([]);
    answer.complete();
    await fixture.whenStable();
    expect(text()).toContain('No waterings in the last 8 weeks');
  });

  it('offers to try again when loading fails', async () => {
    await open(() => throwError(() => new Error('offline')));
    await fixture.whenStable();
    expect(text()).toContain("Couldn't load the waterings");
  });
});
