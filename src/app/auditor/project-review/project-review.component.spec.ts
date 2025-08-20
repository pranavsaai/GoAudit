import { ComponentFixture, TestBed, waitForAsync } from '@angular/core/testing';

import { ProjectReviewComponent } from './project-review.component';

describe('ProjectReviewComponent', () => {
  let component: ProjectReviewComponent;
  let fixture: ComponentFixture<ProjectReviewComponent>;

  beforeEach(waitForAsync(() => {
    TestBed.configureTestingModule({
      imports: [ProjectReviewComponent],
    }).compileComponents();

    fixture = TestBed.createComponent(ProjectReviewComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  }));

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
