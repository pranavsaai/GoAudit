import { ComponentFixture, TestBed, waitForAsync } from '@angular/core/testing';

import { ProjectAcceptanceComponent } from './project-acceptance.component';

describe('ProjectAcceptanceComponent', () => {
  let component: ProjectAcceptanceComponent;
  let fixture: ComponentFixture<ProjectAcceptanceComponent>;

  beforeEach(waitForAsync(() => {
    TestBed.configureTestingModule({
      imports: [ProjectAcceptanceComponent],
    }).compileComponents();

    fixture = TestBed.createComponent(ProjectAcceptanceComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  }));

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
