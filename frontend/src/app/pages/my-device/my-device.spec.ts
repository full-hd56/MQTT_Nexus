import { ComponentFixture, TestBed } from '@angular/core/testing';
import { MyDevice } from './my-device';

describe('MyDevice', () => {
  let component: MyDevice;
  let fixture: ComponentFixture<MyDevice>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [MyDevice],
    }).compileComponents();

    fixture = TestBed.createComponent(MyDevice);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
