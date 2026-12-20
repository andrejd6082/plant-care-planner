import { Component, DestroyRef, ElementRef, effect, inject, input, viewChild } from '@angular/core';
import { formatDate } from '@angular/common';
import { BarController, BarElement, CategoryScale, Chart, Legend, LinearScale, Tooltip } from 'chart.js';
import { PEOPLE, Week } from './weeks';

// Only the parts of Chart.js this chart needs, to keep the download small.
Chart.register(BarController, BarElement, CategoryScale, LinearScale, Legend, Tooltip);

// One colour per person, in the order of PEOPLE. Blue, orange and aqua can be
// told apart with colour blindness; grey is for "Other".
const COLOURS = ['#257de0', '#f47230', '#00b894', '#8a938a'];

// A stacked bar per week, one colour per person. The page shows the same
// numbers in a table, because a canvas can't be read by a screen reader.
@Component({
  selector: 'app-waterings-chart',
  template: `<canvas #canvas role="img" aria-label="Waterings per week and person. The same numbers are in the table below."></canvas>`,
  styles: `
    :host {
      position: relative; /* Chart.js sizes the canvas to this box */
      display: block;
      height: 20rem;
    }
  `,
})
export class WateringsChart {
  readonly weeks = input.required<Week[]>();
  private readonly canvas = viewChild.required<ElementRef<HTMLCanvasElement>>('canvas');

  constructor() {
    let chart: Chart | undefined;
    effect(() => {
      chart?.destroy();
      chart = this.draw(this.weeks());
    });
    inject(DestroyRef).onDestroy(() => chart?.destroy());
  }

  private draw(weeks: Week[]): Chart {
    const datasets = PEOPLE.map((person, i) => ({
      label: person,
      data: weeks.map((week) => week.counts[i]),
      backgroundColor: COLOURS[i],
      borderColor: '#fff', // a thin gap between the stacked parts
      borderWidth: { top: 2 },
      borderRadius: 4,
      maxBarThickness: 40,
    })).filter((set) => set.data.some((n) => n > 0)); // no legend entry for people without waterings

    return new Chart(this.canvas().nativeElement, {
      type: 'bar',
      data: { labels: weeks.map((week) => formatDate(week.start, 'd MMM', 'en-US')), datasets },
      options: {
        animation: false,
        maintainAspectRatio: false,
        interaction: { mode: 'index', intersect: false }, // hover anywhere above a week
        scales: {
          x: { stacked: true, grid: { display: false }, title: { display: true, text: 'Week starting' } },
          y: { stacked: true, beginAtZero: true, ticks: { precision: 0 }, grid: { color: '#e3e8e2' }, border: { display: false } },
        },
        plugins: {
          legend: { position: 'top', align: 'start', labels: { boxWidth: 12, boxHeight: 12 } },
          tooltip: { callbacks: { title: ([item]) => `Week of ${item.label}` } },
        },
      },
    });
  }
}
