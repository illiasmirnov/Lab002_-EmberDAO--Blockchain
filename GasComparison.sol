// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;
/// @title Isolated gas benchmarks for two equivalent storage layouts.
contract GasComparison {
    struct Wide {address author;
        uint256 deadline;
        uint256 state;
        }
    struct Packed {address author;
        uint64 deadline;
        uint8 state;
        }
    mapping(uint256=>Wide) private wide;
    mapping(uint256=>Packed) private packed;
    mapping(uint256=>uint256) private first;
    mapping(uint256=>uint256) private second;
    /// @notice Stores proposal metadata in separate slots.
    function writeWide(uint256 id,address author,uint64 deadline,uint8 state) external {wide[id]=Wide(author,deadline,state);
        }
    /// @notice Stores the same proposal metadata in one packed slot.
    function writePacked(uint256 id,address author,uint64 deadline,uint8 state) external {packed[id]=Packed(author,deadline,state);
        }
    /// @notice Explicitly initializes a fresh counter to zero.
    function explicitZero(uint256 id) external {first[id]=0;
        first[id+1]=1;
        }
    /// @notice Uses the EVM default zero value for a fresh key.
    function implicitZero(uint256 id) external {second[id+1]=1;
        }
}
