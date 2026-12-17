//! Commitment Vault — commit a Poseidon hash now, reveal the secret later.
//!
//! Hash scheme: `poseidon(message, salt)` where `message` is a Cairo short string
//! (up to 31 bytes). The salt should be a random felt so others cannot brute-force
//! short messages from the on-chain commitment alone.

use starknet::ContractAddress;

/// Snapshot of one account's vault slot.
#[derive(Drop, Copy, Serde, starknet::Store)]
pub struct Commitment {
    pub hash: felt252,
    pub message: felt252,
    pub revealed: bool,
    pub exists: bool,
}

/// Public interface for the Commitment Vault.
#[starknet::interface]
pub trait ICommitmentVault<TContractState> {
    /// Store a commitment hash for the caller. Fails if an unrevealed commitment exists.
    fn commit(ref self: TContractState, commitment_hash: felt252);
    /// Reveal `message` + `salt`. Verifies they match the stored Poseidon commitment.
    fn reveal(ref self: TContractState, message: felt252, salt: felt252);
    /// Read the vault entry for `account`.
    fn get_commitment(self: @TContractState, account: ContractAddress) -> Commitment;
    /// On-chain helper that matches the off-chain hashing used by the frontend.
    fn hash_commitment(self: @TContractState, message: felt252, salt: felt252) -> felt252;
}

#[starknet::contract]
pub mod CommitmentVault {
    use core::hash::{HashStateExTrait, HashStateTrait};
    use core::poseidon::PoseidonTrait;
    use starknet::storage::{Map, StorageMapReadAccess, StorageMapWriteAccess};
    use starknet::{ContractAddress, get_caller_address};
    use super::{Commitment, ICommitmentVault};

    #[storage]
    struct Storage {
        entries: Map<ContractAddress, Commitment>,
    }

    #[event]
    #[derive(Drop, starknet::Event)]
    pub enum Event {
        Committed: Committed,
        Revealed: Revealed,
    }

    #[derive(Drop, starknet::Event)]
    pub struct Committed {
        #[key]
        pub account: ContractAddress,
        pub commitment_hash: felt252,
    }

    #[derive(Drop, starknet::Event)]
    pub struct Revealed {
        #[key]
        pub account: ContractAddress,
        pub message: felt252,
        pub commitment_hash: felt252,
    }

    fn poseidon_commitment(message: felt252, salt: felt252) -> felt252 {
        PoseidonTrait::new().update_with(message).update_with(salt).finalize()
    }

    #[abi(embed_v0)]
    impl CommitmentVaultImpl of ICommitmentVault<ContractState> {
        fn commit(ref self: ContractState, commitment_hash: felt252) {
            assert(commitment_hash != 0, 'Hash cannot be zero');
            let caller = get_caller_address();
            let current = self.entries.read(caller);
            assert(!current.exists || current.revealed, 'Reveal before recommit');

            let entry = Commitment {
                hash: commitment_hash, message: 0, revealed: false, exists: true,
            };
            self.entries.write(caller, entry);
            self.emit(Committed { account: caller, commitment_hash });
        }

        fn reveal(ref self: ContractState, message: felt252, salt: felt252) {
            assert(message != 0, 'Message cannot be empty');
            let caller = get_caller_address();
            let current = self.entries.read(caller);
            assert(current.exists, 'No commitment found');
            assert(!current.revealed, 'Already revealed');

            let expected = poseidon_commitment(message, salt);
            assert(expected == current.hash, 'Invalid reveal');

            let entry = Commitment {
                hash: current.hash, message: message, revealed: true, exists: true,
            };
            self.entries.write(caller, entry);
            self
                .emit(
                    Revealed {
                        account: caller, message: message, commitment_hash: current.hash,
                    },
                );
        }

        fn get_commitment(self: @ContractState, account: ContractAddress) -> Commitment {
            self.entries.read(account)
        }

        fn hash_commitment(self: @ContractState, message: felt252, salt: felt252) -> felt252 {
            poseidon_commitment(message, salt)
        }
    }
}

