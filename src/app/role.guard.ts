import { Injectable } from '@angular/core';
import { CanActivate, Router, ActivatedRouteSnapshot } from '@angular/router';
import { AuthService } from './shared/services/auth.service';
import { Observable } from 'rxjs';

@Injectable({
  providedIn: 'root'
})
export class RoleGuard implements CanActivate {
  constructor(private authService: AuthService, private router: Router) {}

  canActivate(route: ActivatedRouteSnapshot): Observable<boolean> | Promise<boolean> | boolean {
    const user = this.authService.getUserRole();
    const allowedRoles = route.data['roles'] as string[];
    if (user && allowedRoles.includes(user)) {
      return true;
    }
    this.router.navigate(['login']); // Updated to ['login'] for app folder
    return false;
  }
}