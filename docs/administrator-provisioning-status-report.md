# Administrator Provisioning Status Report

## Executive Summary

This review was performed to establish why the application could not create its first administrator and to agree a safe way forward before user acceptance testing (UAT).

The goal is to create the first Portfolio Administrator for the P&C Workplan application. Administrator access is required before UAT can proceed because the administrator approves access, supports role-based testing, and can manage the application’s controlled authorization records.

The agreed approach is to provision the first administrator through an approved Fabric/Rayfin administrative process. This avoids weakening the application’s security controls.

## What We Tested

- **Deployment validation:** Confirmed that the application and its backend services are deployed to the intended Fabric environment.
- **Authentication validation:** Confirmed that the application can identify an authenticated user.
- **Token validation:** Confirmed that the application checks the trusted identity information required for access decisions.
- **Secret configuration:** Confirmed that the required authorization configuration is available to the deployed application.
- **Bootstrap testing:** Tested the original first-administrator process. It could read the authorization data but could not create the required records.
- **Repair-function testing:** Tested a temporary repair process intended to create the first administrator. It was also unable to create the authorization record under the current security model.
- **Diagnostic-function testing:** Used a read-only diagnostic process to check the current authorization state without changing any data.

## What We Found

The application can successfully read authorization information.

The application cannot create authorization records using the current platform security model. This is expected for ordinary application access because administrator records are security-sensitive.

There is currently no Portfolio Administrator in the application.

There is currently no bootstrap record showing that the first-administrator process has completed or is in progress.

## Root Cause

The application security model intentionally prevents ordinary users from creating administrator records. This protects the application from a user granting administrator access to themselves or another person.

Rayfin Functions use the permissions of the person who calls them when they access the application’s authorization data. The Functions do not automatically receive a separate elevated permission to create administrator records.

As a result, the bootstrap process can check the current state but cannot create the first administrator under the current platform model.

## Temporary Resolution

The first Portfolio Administrator will be provisioned through an approved administrative provisioning process managed by the Fabric/Rayfin platform owner.

The record to be created is:

- **Email:** raymond.devera@corrections.govt.nz
- **Role:** Portfolio Administrator
- **Active:** true

The provisioning process must be performed against the intended environment, recorded for audit purposes, and limited to this one initial administrator. Normal application security controls must remain unchanged.

## Risks

- UAT cannot proceed fully until a Portfolio Administrator exists.
- Opening administrator record creation to all authenticated users would create a serious security risk, including self-assigned administrator access.
- The initial provisioning must be performed against the correct Fabric environment to avoid creating access in the wrong deployment.
- The temporary bootstrap and diagnostic utilities must not become a permanent alternative to normal access administration.

## Recommended Next Steps

1. The Platform Owner provisions the first Portfolio Administrator through the approved administrative process.
2. The delivery team runs the read-only `getBootstrapStatus` validation.
3. The team verifies that the administrator can access the application and perform the required administrator activities.
4. The team removes the temporary bootstrap and diagnostic utilities after validation.
5. The project proceeds with UAT.

## Current Status

**Status: Amber – Awaiting Platform Provisioning**

The application is deployed and the investigation is complete. Progress is waiting on the Platform Owner to provision the first Portfolio Administrator through the approved administrative process.

## Glossary

- **Portfolio Administrator:** A trusted person who has application-wide administration responsibilities, including supporting access and authorization management.
- **Bootstrap:** The one-time process used to establish the first administrator when no administrator exists yet.
- **UAT:** User acceptance testing, where business users confirm that the application meets the agreed requirements before release.
- **Fabric/Rayfin:** Microsoft Fabric provides the managed platform environment, and Rayfin provides the application framework and services used by this project.
