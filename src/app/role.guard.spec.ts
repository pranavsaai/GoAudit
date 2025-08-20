import { TestBed } from '@angular/core/testing';
import { RoleGuard } from './role.guard';
import { AuthService } from './shared/services/auth.service';
import { Router, ActivatedRouteSnapshot } from '@angular/router';

describe('RoleGuard', () => {
  let guard: RoleGuard;
  let authService: jasmine.SpyObj<AuthService>;
  let router: jasmine.SpyObj<Router>;

  beforeEach(() => {
    const authServiceSpy = jasmine.createSpyObj('AuthService', ['getUserRole']);
    const routerSpy = jasmine.createSpyObj('Router', ['navigate']);

    TestBed.configureTestingModule({
      providers: [
        RoleGuard,
        { provide: AuthService, useValue: authServiceSpy },
        { provide: Router, useValue: routerSpy }
      ]
    });

    guard = TestBed.inject(RoleGuard);
    authService = TestBed.inject(AuthService) as jasmine.SpyObj<AuthService>;
    router = TestBed.inject(Router) as jasmine.SpyObj<Router>;
  });

  it('should be created', () => {
    expect(guard).toBeTruthy();
  });

  it('should allow access when user role matches allowed roles', () => {
    const route = new ActivatedRouteSnapshot();
    route.data = { roles: ['auditor'] };
    authService.getUserRole.and.returnValue('auditor');
    const result = guard.canActivate(route);
    expect(result).toBeTrue();
    expect(router.navigate).not.toHaveBeenCalled();
  });

  it('should redirect and return false when user role does not match', () => {
    const route = new ActivatedRouteSnapshot();
    route.data = { roles: ['auditor'] };
    authService.getUserRole.and.returnValue('client');
    const result = guard.canActivate(route);
    expect(result).toBeFalse();
    expect(router.navigate).toHaveBeenCalledWith(['login']);
  });

  it('should redirect and return false when no user role', () => {
    const route = new ActivatedRouteSnapshot();
    route.data = { roles: ['auditor'] };
    authService.getUserRole.and.returnValue(null);
    const result = guard.canActivate(route);
    expect(result).toBeFalse();
    expect(router.navigate).toHaveBeenCalledWith(['login']);
  });
});