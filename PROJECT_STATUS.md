# NamVamsam - Development Journal

## Founders

vasu
Vishnu

---

# Project Vision

NamVamsam is a Family Tree and Family Heritage application.

The goal is to allow users to:

- Add family members
- Create relationships
- Build family trees
- Connect families through marriage
- Preserve family memories
- Create a digital family heritage platform

Long-term vision:

Example:

PADMANABAN ❤️ VIJAYA
        │
      VISHNU

Later:

- Grandparents
- Great-grandparents
- Extended family
- Marriage linking between families
- Memories and photos
- Timeline of life events

---

# Technology Stack

Frontend:
- Next.js
- React
- TypeScript
- Tailwind CSS

Development Tool:
- VS Code

Runtime:
- Node.js

Version Control:
- Git

Current Database:
- Browser Local Storage

Planned Database:
- Supabase

Planned Hosting:
- Vercel / Azure

---

# Project Setup Completed

✅ VS Code Installed

✅ Node.js Installed

✅ Git Installed

✅ Next.js Project Created

✅ Tailwind CSS Enabled

✅ Application running on:

http://localhost:3000

---

# Current Project Structure

src

app
- page.tsx

components
- Header.tsx
- AddMemberForm.tsx
- MemberCard.tsx
- AddRelationshipForm.tsx
- RelationshipCard.tsx
- FamilyTree.tsx

---

# Features Completed

## Header Component

Displays:

- NamVamsam title
- Navigation section

Completed.

---

## Add Family Member

Fields:

- Name
- Date Of Birth
- Gender
- Relationship

Completed.

---

## Member Cards

Displays:

- Name
- Gender
- Date Of Birth
- Relationship

Completed.

---

## Delete Member

Delete button added.

Member can be removed from UI.

Completed.

---

## Add Relationship

Relationship Types:

- Father Of
- Mother Of
- Husband Of
- Wife Of
- Brother Of
- Sister Of

Completed.

---

## Relationship Cards

Displays:

PADMANABAN
↓ Father Of ↓
VISHNU

Completed.

---

## Delete Relationship

Relationship Remove Button implemented.

Completed.

---

## Family Tree Logic

Current Family Tree supports:

Father:
PADMANABAN

Mother:
VIJAYA

Child:
VISHNU

Visual Output:

PADMANABAN ❤️ VIJAYA
        │
      VISHNU

Current implementation is basic.

Needs improvement later.

---

# Local Storage

Implemented.

Current Status:

Members persist after browser refresh.

Local Storage Keys:

members

relationships

Data survives refresh.

---

# Current Data Model

Member

{
  id: number,
  name: string,
  gender: string,
  dob: string,
  relationship: string
}

Relationship

{
  from: string,
  relation: string,
  to: string
}

---

# MVP Status

Version: 0.1

Completed:

✅ Add Member
✅ Delete Member
✅ Add Relationship
✅ Delete Relationship
✅ Family Tree
✅ Local Storage
✅ Husband/Wife Relationship
✅ Parent Child Relationship

---

# Next Priority Features

## Priority 1

Edit Member

Example:

PADU

becomes

PADMANABAN

without deleting.

---

## Priority 2

Delete Cascade

When deleting:

VISHNU

Automatically remove:

PADMANABAN → Father Of → VISHNU

VIJAYA → Mother Of → VISHNU

---

## Priority 3

Relationship Validation

Prevent:

VISHNU → Father Of → VISHNU

Prevent duplicates.

---

## Priority 4

Better Family Tree UI

Current:

PADMANABAN ❤️ VIJAYA
        │
      VISHNU

Future:

Grandfather
      │

PADMANABAN ❤️ VIJAYA
        │

      VISHNU

---

## Priority 5

Supabase

Create cloud database.

Tables:

Members

Relationships

Move away from Local Storage.

---

## Priority 6

Authentication

Google Login

Email Login

Family Ownership

---

## Priority 7

Family Memories

Attach:

- Photos
- Videos
- Stories

to each family member.

---

# Long-Term Roadmap

Version 0.2

- Edit Member
- Supabase
- Authentication

Version 0.3

- Family Memories
- Photos
- Documents

Version 0.4

- Marriage Linking Between Families

Version 0.5

- Multi Generation Family Tree

Version 1.0

- Digital Family Heritage Platform

---

# Current Known Working State

Family member:

VISHNU

Relationship:

PADMANABAN → Father Of → VISHNU

VIJAYA → Mother Of → VISHNU

PADMANABAN → Husband Of → VIJAYA

Tree:

PADMANABAN ❤️ VIJAYA
        │
      VISHNU

Application works successfully on localhost.

Conditions
✅ No duplicate relationships
 ✅ Only one father per child
 ✅ Only one mother per child
 ✅ One spouse only
 ✅ Self-marriage blocked
 ✅ Parent older than child
 ✅ Brother must be male
 ✅ Sister must be female
 ✅ Father must be male
 ✅ Mother must be female
 ✅ Husband/Wife gender validation on both people