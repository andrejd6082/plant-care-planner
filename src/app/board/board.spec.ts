import { CdkDropList } from '@angular/cdk/drag-drop';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { provideRouter } from '@angular/router';
import { environment } from '../../environments/environment';
import { Plant } from '../plants/plant';
import { Board } from './board';

const basil = { id: 2, name: 'Basil', species: 'Ocimum basilicum', room: 'Kitchen' } as Plant;
const orchid = { id: 3, name: 'Orchid', species: 'Phalaenopsis', room: 'Bedroom' } as Plant;

describe('Board', () => {
  let fixture: ComponentFixture<Board>;
  let backend: HttpTestingController;
  const page = () => fixture.nativeElement as HTMLElement;
  const namesIn = (room: string) =>
    [...page().querySelectorAll(`section[aria-label="${room}"] .name`)].map((n) => n.textContent);

  function chooseRoom(plant: Plant, room: string) {
    const select = page().querySelector<HTMLSelectElement>(`#move-${plant.id}`)!;
    select.value = room;
    select.parentElement!.querySelector('button')!.click();
  }

  beforeEach(async () => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting(), provideRouter([])],
    });
    backend = TestBed.inject(HttpTestingController);
    fixture = TestBed.createComponent(Board);
    document.body.append(page()); // focus only works inside the document
    fixture.detectChanges();
    backend
      .expectOne(`${environment.apiUrl}/plants?size=100`)
      .flush({ content: [basil, orchid], totalElements: 2 });
    await fixture.whenStable();
  });

  afterEach(() => backend.verify());

  it('shows every plant under its room', () => {
    expect(namesIn('Kitchen')).toEqual(['Basil']);
    expect(namesIn('Bedroom')).toEqual(['Orchid']);
  });

  it('moves a plant without dragging, saves it and keeps the focus on it', async () => {
    chooseRoom(basil, 'Bedroom');
    await fixture.whenStable();
    expect(namesIn('Bedroom')).toEqual(['Basil', 'Orchid']);
    expect(page().textContent).toContain('Moved Basil to Bedroom.');
    expect(document.activeElement?.id).toBe('move-2');

    const request = backend.expectOne(`${environment.apiUrl}/plants/2/room?room=Bedroom`);
    expect(request.request.method).toBe('PATCH');
    request.flush({ ...basil, room: 'Bedroom' });
    await fixture.whenStable();
    expect(namesIn('Bedroom')).toEqual(['Basil', 'Orchid']);
    // The empty room stays, so the plant can be moved back.
    expect(page().querySelector('section[aria-label="Kitchen"]')?.textContent).toContain('No plants here');
  });

  it('puts the plant back and says so when the move could not be saved', async () => {
    chooseRoom(basil, 'Bedroom');
    backend.expectOne(`${environment.apiUrl}/plants/2/room?room=Bedroom`).error(new ProgressEvent('error'));
    await fixture.whenStable();
    expect(namesIn('Kitchen')).toEqual(['Basil']);
    expect(page().textContent).toContain("Couldn't save the move, so Basil is back in Kitchen.");
  });

  it('saves a plant dropped on another room, but not one dropped in its own', () => {
    const lists = fixture.debugElement.queryAll(By.directive(CdkDropList));
    const dropOn = (index: number) =>
      lists[index].triggerEventHandler('cdkDropListDropped', {
        item: { data: basil },
        container: lists[index].injector.get(CdkDropList),
      });

    dropOn(1); // Kitchen, where it already is
    backend.expectNone((request) => request.method === 'PATCH');
    dropOn(0); // Bedroom
    backend.expectOne(`${environment.apiUrl}/plants/2/room?room=Bedroom`).flush({});
  });
});
