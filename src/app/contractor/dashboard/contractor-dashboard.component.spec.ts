import { ComponentFixture, TestBed, waitForAsync } from '@angular/core/testing';

import { ContractorDashboardComponent } from './contractor-dashboard.component';

describe('DashboardComponent', () => {
  let component: ContractorDashboardComponent;
  let fixture: ComponentFixture<ContractorDashboardComponent>;

  beforeEach(waitForAsync(() => {
    TestBed.configureTestingModule({
      imports: [ContractorDashboardComponent],
    }).compileComponents();

    fixture = TestBed.createComponent(ContractorDashboardComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  }));

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
