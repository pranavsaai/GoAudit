import { ComponentFixture, TestBed, waitForAsync } from '@angular/core/testing';

import { ClientAuditMonitoringComponent } from './client-audit-monitoring.component';

describe('ClientAuditMonitoringComponent', () => {
  let component: ClientAuditMonitoringComponent;
  let fixture: ComponentFixture<ClientAuditMonitoringComponent>;

  beforeEach(waitForAsync(() => {
    TestBed.configureTestingModule({
      imports: [ClientAuditMonitoringComponent],
    }).compileComponents();

    fixture = TestBed.createComponent(ClientAuditMonitoringComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  }));

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
