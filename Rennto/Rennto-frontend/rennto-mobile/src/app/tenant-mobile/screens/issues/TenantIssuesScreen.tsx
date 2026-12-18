import React from 'react';
import {
  TenantServiceDeskScreen,
  TenantServiceDeskScreenProps,
} from '../service-desk/TenantServiceDeskScreen';

/**
 * Tenant Issues screen now hosts the Service Desk
 * (incorporating Maintenance Issues and Stay/Owner Requests).
 */
export function TenantIssuesScreen(props: TenantServiceDeskScreenProps) {
  return <TenantServiceDeskScreen {...props} />;
}

export default TenantIssuesScreen;
