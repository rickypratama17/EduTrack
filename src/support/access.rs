use crate::models::{Role, User};

/// The owner whose students and photos `user` may see. Admins see every record;
/// teachers only see the records they created.
pub fn owner_scope(user: &User) -> Option<u64> {
    (user.role != Role::Admin).then_some(user.id)
}
