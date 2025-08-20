import { ComponentFixture, TestBed, waitForAsync } from '@angular/core/testing';

import { ContractorCommunicationComponent } from './communication.component';

describe('CommunicationComponent', () => {
  let component: ContractorCommunicationComponent;
  let fixture: ComponentFixture<ContractorCommunicationComponent>;

  beforeEach(waitForAsync(() => {
    TestBed.configureTestingModule({
      imports: [ContractorCommunicationComponent],
    }).compileComponents();

    fixture = TestBed.createComponent(ContractorCommunicationComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  }));

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
