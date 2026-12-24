import { TestBed } from '@angular/core/testing';
import { PlantIcon, iconFor } from './plant-icon';

describe('iconFor', () => {
  it('finds the icon by species, in Latin or English, in any case', () => {
    expect(iconFor({ name: 'Spiky', species: 'Cactaceae' })).toBe('🌵');
    expect(iconFor({ name: 'Spiky', species: 'christmas CACTUS' })).toBe('🌵');
  });

  it('also looks at the name when the species is not known', () => {
    expect(iconFor({ name: 'Kitchen Basil', species: 'Ocimum' })).toBe('🌿');
  });

  it('trusts the species more than the name', () => {
    expect(iconFor({ name: 'Fern', species: 'Monstera deliciosa' })).toBe('🍃');
  });

  it('shows a rose for the swamp rose', () => {
    expect(iconFor({ name: 'Swamp rose', species: 'Rosa Palustris' })).toBe('🌹');
  });

  it('uses a plant pot for every other plant', () => {
    expect(iconFor({ name: 'Jade Plant', species: 'Crassula ovata' })).toBe('🪴');
  });
});

describe('PlantIcon', () => {
  it('is hidden from screen readers', () => {
    const fixture = TestBed.createComponent(PlantIcon);
    fixture.componentRef.setInput('plant', { name: 'Orchid', species: 'Phalaenopsis' });
    fixture.detectChanges();
    const icon = fixture.nativeElement as HTMLElement;
    expect(icon.textContent).toBe('🌸');
    expect(icon.getAttribute('aria-hidden')).toBe('true');
  });
});
