// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;
import "./AccessHub.sol";
/// @title Integrity registry for off-chain evidence
contract EvidenceRegistry {
    AccessHub public immutable hub;
    mapping(bytes32 => address) public owners;
    error Unauthorized();
        error Paused();
        error InvalidHash();
        error AlreadyRegistered();
    event EvidenceRegistered(bytes32 indexed hash,address indexed owner);
    constructor(AccessHub access) { hub=access;
        }
    /// @notice Records SHA-256 digest of off-chain bytes, not the bytes themselves.
    function register(bytes32 digest) external {
        if(hub.paused()) { revert Paused();
        }
        if(!hub.members(msg.sender)) { revert Unauthorized();
        }
        if(digest==bytes32(0)) { revert InvalidHash();
        }
        if(owners[digest]!=address(0)) { revert AlreadyRegistered();
        }
        owners[digest]=msg.sender;
        emit EvidenceRegistered(digest,msg.sender);
    }
    /// @notice Confirms that the digest belongs to a particular participant.
    function belongsTo(bytes32 digest,address owner) external view returns(bool) {return owner!=address(0) && owners[digest]==owner;
        }
}
