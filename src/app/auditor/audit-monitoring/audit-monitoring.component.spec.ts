import { ComponentFixture, TestBed, waitForAsync } from '@angular/core/testing';

import { AuditMonitoringComponent } from './audit-monitoring.component';

describe('AuditMonitoringComponent', () => {
  let component: AuditMonitoringComponent;
  let fixture: ComponentFixture<AuditMonitoringComponent>;

  beforeEach(waitForAsync(() => {
    TestBed.configureTestingModule({
      imports: [AuditMonitoringComponent],
    }).compileComponents();

    fixture = TestBed.createComponent(AuditMonitoringComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  }));

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
