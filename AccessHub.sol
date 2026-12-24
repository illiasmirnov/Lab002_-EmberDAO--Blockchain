// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;
/// @title Central access and emergency controls
contract AccessHub {
    address public immutable admin;
    address public oracle;
    address public pendingOracle;
    bool public paused;
    mapping(address => bool) public members;
    error Unauthorized();
        error InvalidAddress();
        error NoChange();
    event MemberChanged(address indexed account, bool enabled);
    event OracleProposed(address indexed account);
    event OracleChanged(address indexed previous, address indexed current);
    event PauseChanged(bool paused);
    modifier onlyAdmin() { if(msg.sender!=admin) { revert Unauthorized();
        }
        _;
        }
    /// @notice Creates administrator and oracle roles.
    constructor(address initialOracle) { if(initialOracle==address(0)) { revert InvalidAddress();
        }
        admin=msg.sender;
        oracle=initialOracle;
        }
    /// @notice Enables or disables a participant.
    function setMember(address account,bool enabled) external onlyAdmin { if(account==address(0)) { revert InvalidAddress();
        }
        if(members[account]==enabled) { revert NoChange();
        }
        members[account]=enabled;
        emit MemberChanged(account,enabled);
        }
    /// @notice Starts a two-step oracle replacement.
    function proposeOracle(address next) external onlyAdmin { if(next==address(0) || next==oracle) { revert InvalidAddress();
        }
        pendingOracle=next;
        emit OracleProposed(next);
        }
    /// @notice Accepts oracle role from the nominated address.
    function acceptOracle() external { if(msg.sender!=pendingOracle) { revert Unauthorized();
        }
        address old=oracle;
        oracle=msg.sender;
        pendingOracle=address(0);
        emit OracleChanged(old,msg.sender);
        }
    /// @notice Stops or resumes business operations.
    function setPaused(bool value) external onlyAdmin { if(paused==value) { revert NoChange();
        }
        paused=value;
        emit PauseChanged(value);
        }
}
