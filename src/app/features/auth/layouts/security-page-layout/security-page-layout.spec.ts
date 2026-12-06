import { ComponentFixture, TestBed } from '@angular/core/testing';
import { SecurityPageLayout } from './security-page-layout';

describe('SecurityPageLayout', () => {
  let component: SecurityPageLayout;
  let fixture: ComponentFixture<SecurityPageLayout>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [SecurityPageLayout],
    }).compileComponents();

    fixture = TestBed.createComponent(SecurityPageLayout);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
