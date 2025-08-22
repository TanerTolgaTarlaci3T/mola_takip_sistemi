# Mola Tracker - Updated Todo List

## 🔧 Major Updates Required

### Authentication System
- [x] Remove registration functionality
- [x] Login-only system
- [x] Two default admins: demir/SimSek, backup/kage
- [ ] Admin can add new users functionality

### Admin Panel Redesign
- [ ] User boxes display (green=good, red=problem)
- [ ] Red boxes show first (priority sorting)
- [ ] Add new user functionality with username/password
- [ ] Click user box to see individual user panel/report
- [ ] Information panel for historical data

### Mola System Fix
- [ ] Persistent mola tracking (survives page refresh/logout)
- [ ] Total 1 hour per day, not reset on each break
- [ ] Store remaining break time in database/localStorage
- [ ] Break time continues from where left off

### Daily Reset & Reporting
- [ ] Automatic data reset at 12:00 AM
- [ ] Daily report generation and storage
- [ ] Historical user activity tracking

### Extra Work Rules Implementation
- [ ] 10:00-10:10 arrival: 1 hour extra work
- [ ] 10:10-10:20 arrival: 2 hours extra work
- [ ] 10:20+ arrival: NO PAYMENT warning
- [ ] Break rule violation: extra work penalty
- [ ] End-of-day report calculation

### User Personal Panel
- [ ] Past days report display
- [ ] Daily work summary with penalties/rewards
- [ ] Historical activity view
- [ ] Example messages implementation:
  - "12/10/2025 - 1 saat extra mesai, 10:09'da geldiğin için"
  - "12/11/2025 - geç gelmedin. mola kuralına uydun. teşekkür ediyoruz :)"
  - etc.

### Technical Implementation
- [ ] Enhanced localStorage structure
- [ ] Daily calculation functions
- [ ] Midnight reset scheduler
- [ ] Data persistence across sessions
- [ ] Thread-safe operations

### UI/UX Improvements
- [ ] Soft user boxes in admin panel
- [ ] Color-coded status system
- [ ] Elegant information panels
- [ ] Responsive design maintenance

## Database Integration Considerations
- [ ] Plan for future database migration
- [ ] Data structure design for scalability
- [ ] Consider concurrent user handling

## Priority Order
1. Fix mola persistence system
2. Implement daily reset mechanism
3. Add default admins and remove registration
4. Redesign admin panel with user boxes
5. Add user management functionality
6. Implement penalty calculation system
7. Create historical reporting system

Let's get started! 💪
