use commitment_vault::{
    ICommitmentVaultDispatcher, ICommitmentVaultDispatcherTrait, ICommitmentVaultSafeDispatcher,
    ICommitmentVaultSafeDispatcherTrait,
};
use snforge_std::{
    ContractClassTrait, DeclareResultTrait, EventSpyAssertionsTrait, declare, spy_events,
    start_cheat_caller_address, stop_cheat_caller_address,
};
use starknet::{ContractAddress, SyscallResultTrait};

use commitment_vault::CommitmentVault::{Committed, Event as VaultEvent, Revealed};

fn deploy_vault() -> ContractAddress {
    let contract = declare("CommitmentVault").unwrap_syscall().contract_class();
    let (contract_address, _) = contract.deploy(@ArrayTrait::new()).unwrap_syscall();
    contract_address
}

fn alice() -> ContractAddress {
    0xA11CE.try_into().unwrap()
}

fn bob() -> ContractAddress {
    0xB0B.try_into().unwrap()
}

#[test]
fn test_commit_and_reveal() {
    let contract_address = deploy_vault();
    let dispatcher = ICommitmentVaultDispatcher { contract_address };

    let message: felt252 = 'final: starknet wins';
    let salt: felt252 = 0x5a17;
    let commitment_hash = dispatcher.hash_commitment(message, salt);

    start_cheat_caller_address(contract_address, alice());
    dispatcher.commit(commitment_hash);

    let pending = dispatcher.get_commitment(alice());
    assert(pending.exists, 'should exist');
    assert(!pending.revealed, 'should be sealed');
    assert(pending.hash == commitment_hash, 'hash mismatch');
    assert(pending.message == 0, 'message still sealed');

    dispatcher.reveal(message, salt);
    stop_cheat_caller_address(contract_address);

    let opened = dispatcher.get_commitment(alice());
    assert(opened.revealed, 'should be revealed');
    assert(opened.message == message, 'message mismatch');
}

#[test]
fn test_emit_commit_and_reveal_events() {
    let contract_address = deploy_vault();
    let dispatcher = ICommitmentVaultDispatcher { contract_address };
    let mut spy = spy_events();

    let message: felt252 = 'ship cairo';
    let salt: felt252 = 42;
    let commitment_hash = dispatcher.hash_commitment(message, salt);

    start_cheat_caller_address(contract_address, alice());
    dispatcher.commit(commitment_hash);
    dispatcher.reveal(message, salt);
    stop_cheat_caller_address(contract_address);

    spy
        .assert_emitted(
            @array![
                (
                    contract_address,
                    VaultEvent::Committed(
                        Committed { account: alice(), commitment_hash: commitment_hash },
                    ),
                ),
                (
                    contract_address,
                    VaultEvent::Revealed(
                        Revealed {
                            account: alice(), message: message, commitment_hash: commitment_hash,
                        },
                    ),
                ),
            ],
        );
}

#[test]
#[feature("safe_dispatcher")]
fn test_cannot_reveal_with_wrong_salt() {
    let contract_address = deploy_vault();
    let dispatcher = ICommitmentVaultDispatcher { contract_address };
    let safe = ICommitmentVaultSafeDispatcher { contract_address };

    let message: felt252 = 'secret';
    let salt: felt252 = 7;
    let commitment_hash = dispatcher.hash_commitment(message, salt);

    start_cheat_caller_address(contract_address, alice());
    dispatcher.commit(commitment_hash);

    match safe.reveal(message, 8) {
        Result::Ok(_) => core::panic_with_felt252('should have panicked'),
        Result::Err(panic_data) => {
            assert(*panic_data.at(0) == 'Invalid reveal', *panic_data.at(0));
        },
    };
    stop_cheat_caller_address(contract_address);
}

#[test]
#[feature("safe_dispatcher")]
fn test_cannot_recommit_before_reveal() {
    let contract_address = deploy_vault();
    let dispatcher = ICommitmentVaultDispatcher { contract_address };
    let safe = ICommitmentVaultSafeDispatcher { contract_address };

    let hash_a = dispatcher.hash_commitment('one', 1);
    let hash_b = dispatcher.hash_commitment('two', 2);

    start_cheat_caller_address(contract_address, alice());
    dispatcher.commit(hash_a);

    match safe.commit(hash_b) {
        Result::Ok(_) => core::panic_with_felt252('should have panicked'),
        Result::Err(panic_data) => {
            assert(*panic_data.at(0) == 'Reveal before recommit', *panic_data.at(0));
        },
    };
    stop_cheat_caller_address(contract_address);
}

#[test]
fn test_can_recommit_after_reveal() {
    let contract_address = deploy_vault();
    let dispatcher = ICommitmentVaultDispatcher { contract_address };

    start_cheat_caller_address(contract_address, alice());
    let first = dispatcher.hash_commitment('first', 11);
    dispatcher.commit(first);
    dispatcher.reveal('first', 11);

    let second = dispatcher.hash_commitment('second', 22);
    dispatcher.commit(second);
    stop_cheat_caller_address(contract_address);

    let entry = dispatcher.get_commitment(alice());
    assert(entry.hash == second, 'expected second hash');
    assert(!entry.revealed, 'new commit is sealed');
}

#[test]
fn test_commitments_are_per_account() {
    let contract_address = deploy_vault();
    let dispatcher = ICommitmentVaultDispatcher { contract_address };

    let alice_hash = dispatcher.hash_commitment('alice-msg', 1);
    let bob_hash = dispatcher.hash_commitment('bob-msg', 2);

    start_cheat_caller_address(contract_address, alice());
    dispatcher.commit(alice_hash);
    stop_cheat_caller_address(contract_address);

    start_cheat_caller_address(contract_address, bob());
    dispatcher.commit(bob_hash);
    stop_cheat_caller_address(contract_address);

    assert(dispatcher.get_commitment(alice()).hash == alice_hash, 'alice slot');
    assert(dispatcher.get_commitment(bob()).hash == bob_hash, 'bob slot');
}


#[test]
fn test_known_hash_vector() {
    let contract_address = deploy_vault();
    let dispatcher = ICommitmentVaultDispatcher { contract_address };
    let h = dispatcher.hash_commitment('final: starknet wins', 0x5a17);
    // Matches starknet.js hash.computePoseidonHashOnElements([message, salt])
    assert(
        h == 0x4f4a7655119ba1ae2ba684e28d4cafae6831c0f096720a9f3042e6d3320e7f4,
        'unexpected hash vector',
    );
}
