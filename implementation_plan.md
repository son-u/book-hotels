# Manual Guest-Allocation Room Configurator

Provide a manual room configurator instead of an automatic solver. Users input their total guests in the Search Bar, and then manually configure their room splits, room types, and meal plans. The total guests assigned to the rooms will always sum up to the search criteria, and users can manually add/remove rooms and assign occupants.

## User Review Required

> [!IMPORTANT]
> **Key Design Rules:**
> 1. **Manual Split Control:** The automatic room solver and "recommended/alternative combinations" are removed.
> 2. **Room Capacity Warnings:** Each room displays its capacity (e.g. Standard: 3 guests, Cottage: 4 guests). If a room has more guests than its capacity (e.g., 6 guests in a 3-capacity room), we display a warning but still allow it ("even 1*6 is their choice").
> 3. **Synced Guest Totals:** The sum of adults and children in all configured rooms will dynamically match the total guests from the search bar. Adjusting counts in one room will balance the counts in other rooms.

## Open Questions

> [!NOTE]
> No open questions. We will proceed to replace the solver with the manual configurator.

## Proposed Changes

### Types & Data Structures

#### [MODIFY] [types.ts](file:///home/pratyushchel/Documents/book-hotels/src/types.ts)
* Keep `GuestRequirement` and `RoomAssignment` types.
* `RoomCombination` is no longer needed since combinations are manually constructed by the user.

---

### Room Configurator UI

#### [DELETE] [roomSolver.ts](file:///home/pratyushchel/Documents/book-hotels/src/lib/roomSolver.ts)
* Remove the solver file as we are doing manual allocations.

#### [NEW] [RoomConfigurator.tsx](file:///home/pratyushchel/Documents/book-hotels/src/components/RoomConfigurator.tsx)
* Displays the list of currently configured rooms.
* For each room, allows the user to:
  * Select its **Room Type** from a dropdown/pill list (Standard, Superior, Cottage).
  * Select its **Meal Plan** choice.
  * Adjust **Adults** and **Children** count in this room.
  * Toggle **Extra Bed** needs for children (ages 5-11).
* Allows adding/removing rooms (up to 8).
* Restricts occupant counters so the sum of all room occupants matches the Search Bar totals (allocating/deallocating guests between rooms).
* Displays a warning badge if any room exceeds its selected type's capacity.

---

### Pricing Engine Integration

#### [MODIFY] [occupancy.ts](file:///home/pratyushchel/Documents/book-hotels/src/lib/occupancy.ts)
* Keep `computeAssignmentCost`.
* Add `calcRoomsCost(assignments: RoomAssignment[], nights: number): number` to sum pricing across the manual rooms setup.

---

### App State & Coordination

#### [MODIFY] [App.tsx](file:///home/pratyushchel/Documents/book-hotels/src/App.tsx)
* Maintain `assignments: RoomAssignment[]` state.
* Sync `assignments` when the search `guests` count changes (e.g. if search changes from 2 to 4 adults, adjust assignments accordingly).
* Render the `RoomConfigurator` component instead of `RoomCombinationSelector`.
* Render `RoomCard` catalog cards as reference showing capacity details.
* Update `PricingSidebar` to display the breakdown for the manual `assignments`.

---

## Verification Plan

### Manual Verification
* Enter "6 Adults" in the search bar. Verify Room 1 starts with 6 adults and shows a capacity warning.
* Click "Add Room" to create Room 2. Verify Room 1 adults decrements to 5 and Room 2 gets 1 adult.
* Change Room 1 type to "Superior Room" and Room 2 to "Heritage Annexe Cottage". Verify pricing sidebar updates correctly.
* Increase Room 2 adults to 3. Verify Room 1 adults decrements to 3. Verify capacity warnings update.
